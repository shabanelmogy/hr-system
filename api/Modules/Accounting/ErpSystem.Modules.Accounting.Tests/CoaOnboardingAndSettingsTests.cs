using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Commands;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Contracts;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Enums;
using ErpSystem.Modules.Accounting.Infrastructure;
using ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.Accounting.Tests;

public sealed class CoaOnboardingAndSettingsTests
{
    [Fact]
    public async Task SaveSettings_PersistsDefaultAccountsAndStrictImmutableMode_AndRejectsSummaryAccounts()
    {
        var actor = new TestActor();
        await using var context = CreateContext(actor);
        var currency = new Currency("EGP", "Egyptian Pound", "جنيه مصري", "E£");
        var book = new Book("MAIN", "الدفتر الرئيسي", "Primary Book");
        var summaryAccount = new Account("4", "الإيرادات", "Revenue", AccountType.Revenue, null, false, ManualPostingPolicy.Allowed, AccountCurrencyPolicy.Any, null);
        var postingAccount = new Account("4201", "أرباح عملة", "FX Gain", AccountType.Revenue, null, true, ManualPostingPolicy.Allowed, AccountCurrencyPolicy.Any, null);
        context.AddRange(currency, book, summaryAccount, postingAccount);
        await context.SaveChangesAsync();

        var handler = new SaveAccountingSettingsCommandHandler(
            new AccountingSettingsReadStore(context),
            new AccountingSettingsWriteStore(context),
            context,
            actor,
            new LedgerSetupErrors(new PassthroughLocalizer()));

        var invalid = await handler.Handle(
            new SaveAccountingSettingsCommand(currency.Id, book.Id, null, FxGainAccountId: summaryAccount.Id),
            CancellationToken.None);
        Assert.True(invalid.IsFailure);
        Assert.Equal("Accounting.Account.InvalidReference", invalid.Error.Code);

        var saved = await handler.Handle(
            new SaveAccountingSettingsCommand(
                currency.Id,
                book.Id,
                null,
                FxGainAccountId: postingAccount.Id,
                RetainedEarningsAccountId: postingAccount.Id,
                StrictImmutableMode: true),
            CancellationToken.None);
        Assert.True(saved.IsSuccess);
        Assert.Equal(postingAccount.Id, saved.Value.FxGainAccountId);
        Assert.Equal(postingAccount.Id, saved.Value.RetainedEarningsAccountId);
        Assert.True(saved.Value.StrictImmutableMode);

        Assert.True(await new AccountWriteStore(context).IsReferencedAsync(postingAccount.Id, CancellationToken.None));
    }

    [Fact]
    public async Task ApplyTemplate_EgyptStandard_SeedsAccountsJournalsMappingsAndSettings_AndBlocksSecondRun()
    {
        var actor = new TestActor();
        await using var context = CreateContext(actor);
        var egp = new Currency("EGP", "Egyptian Pound", "جنيه مصري", "E£");
        context.Currencies.Add(egp);
        await context.SaveChangesAsync();

        var handler = new ApplyCoaOnboardingTemplateCommandHandler(
            new AccountOnboardingStore(context),
            context,
            actor,
            TimeProvider.System,
            new LedgerSetupErrors(new PassthroughLocalizer()));

        var first = await handler.Handle(
            new ApplyCoaOnboardingTemplateCommand(new ApplyCoaTemplateRequest(CoaOnboardingTemplate.EgyptStandard)),
            CancellationToken.None);

        Assert.True(first.IsSuccess);
        Assert.True(first.Value.AccountsCreated >= 25);
        Assert.Equal(6, first.Value.JournalsCreated);
        Assert.True(first.Value.MappingsCreated >= 8);
        Assert.True(first.Value.SettingsUpdated);

        var settings = await context.AccountingCompanySettings.SingleAsync();
        Assert.Equal(egp.Id, settings.FunctionalCurrencyId);
        Assert.NotNull(settings.FxGainAccountId);
        Assert.NotNull(settings.FxLossAccountId);
        Assert.NotNull(settings.RetainedEarningsAccountId);
        Assert.NotNull(settings.RoundingAccountId);
        Assert.False(settings.StrictImmutableMode);

        var second = await handler.Handle(
            new ApplyCoaOnboardingTemplateCommand(new ApplyCoaTemplateRequest(CoaOnboardingTemplate.SaudiStandard)),
            CancellationToken.None);

        Assert.True(second.IsFailure);
        Assert.Equal("Accounting.Account.ChartAlreadyInitialized", second.Error.Code);
    }

    [Fact]
    public async Task ApplyTemplate_SaudiStandard_PrefersSarAndCreatesBlankJournalsWhenRequested()
    {
        var actor = new TestActor();
        await using var context = CreateContext(actor);
        var egp = new Currency("EGP", "Egyptian Pound", "جنيه مصري", "E£");
        var sar = new Currency("SAR", "Saudi Riyal", "ريال سعودي", "SAR");
        context.Currencies.AddRange(egp, sar);
        await context.SaveChangesAsync();

        var handler = new ApplyCoaOnboardingTemplateCommandHandler(
            new AccountOnboardingStore(context),
            context,
            actor,
            TimeProvider.System,
            new LedgerSetupErrors(new PassthroughLocalizer()));

        var result = await handler.Handle(
            new ApplyCoaOnboardingTemplateCommand(new ApplyCoaTemplateRequest(CoaOnboardingTemplate.SaudiStandard)),
            CancellationToken.None);

        Assert.True(result.IsSuccess);
        var settings = await context.AccountingCompanySettings.SingleAsync();
        Assert.Equal(sar.Id, settings.FunctionalCurrencyId);
        Assert.Contains(await context.Accounts.ToListAsync(), item => item.Code == "2103" && item.NameEn.Contains("Zakat"));
    }

    [Fact]
    public async Task ApplyTemplate_Blank_SeedsBookAndStarterJournalsWithoutAccounts()
    {
        var actor = new TestActor();
        await using var context = CreateContext(actor);
        var handler = new ApplyCoaOnboardingTemplateCommandHandler(
            new AccountOnboardingStore(context),
            context,
            actor,
            TimeProvider.System,
            new LedgerSetupErrors(new PassthroughLocalizer()));

        var result = await handler.Handle(
            new ApplyCoaOnboardingTemplateCommand(new ApplyCoaTemplateRequest(CoaOnboardingTemplate.Blank)),
            CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(0, result.Value.AccountsCreated);
        Assert.Equal(6, result.Value.JournalsCreated);
        Assert.Equal(0, result.Value.MappingsCreated);
        Assert.Single(await context.Books.ToListAsync());
    }

    [Fact]
    public async Task ImportAccounts_HandlesParentChildBatch_AndRejectsDuplicatesCyclesAndPostingParents()
    {
        var actor = new TestActor();
        await using var context = CreateContext(actor);
        var handler = new ImportAccountsCommandHandler(
            new AccountOnboardingStore(context),
            context,
            actor,
            new LedgerSetupErrors(new PassthroughLocalizer()));

        // Child listed before parent to verify topological ordering.
        var ok = await handler.Handle(
            new ImportAccountsCommand(new ImportAccountsRequest([
                new ImportAccountRowRequest("1101", "النقدية", "Cash", "11", AccountType.Asset, true),
                new ImportAccountRowRequest("1", "الأصول", "Assets", null, AccountType.Asset, false),
                new ImportAccountRowRequest("11", "الأصول المتداولة", "Current Assets", "1", AccountType.Asset, false)
            ])),
            CancellationToken.None);

        Assert.True(ok.IsSuccess);
        Assert.Equal(3, ok.Value.ImportedCount);
        var cash = await context.Accounts.SingleAsync(item => item.Code == "1101");
        var currentAssets = await context.Accounts.SingleAsync(item => item.Code == "11");
        Assert.Equal(currentAssets.Id, cash.ParentAccountId);

        var duplicate = await handler.Handle(
            new ImportAccountsCommand(new ImportAccountsRequest([
                new ImportAccountRowRequest("1101", "مكرر", "Dup", "11", AccountType.Asset, true)
            ])),
            CancellationToken.None);
        Assert.True(duplicate.IsFailure);
        Assert.Equal("Accounting.Account.ImportInvalid", duplicate.Error.Code);
        var duplicateDiagnostics = Assert.IsAssignableFrom<IReadOnlyList<ImportAccountDiagnostic>>(duplicate.Error.Details!["diagnostics"]);
        Assert.Equal(2, duplicateDiagnostics[0].RowNumber);
        Assert.Equal(nameof(ImportAccountRowRequest.Code), duplicateDiagnostics[0].Field);

        var postingParent = await handler.Handle(
            new ImportAccountsCommand(new ImportAccountsRequest([
                new ImportAccountRowRequest("110101", "فرعي", "Sub", "1101", AccountType.Asset, true)
            ])),
            CancellationToken.None);
        Assert.True(postingParent.IsFailure);
        Assert.Equal("Accounting.Account.ImportInvalid", postingParent.Error.Code);

        var cycle = await handler.Handle(
            new ImportAccountsCommand(new ImportAccountsRequest([
                new ImportAccountRowRequest("91", "أ", "A", "92", AccountType.Asset, false),
                new ImportAccountRowRequest("92", "ب", "B", "91", AccountType.Asset, false)
            ])),
            CancellationToken.None);
        Assert.True(cycle.IsFailure);
        Assert.Equal("Accounting.Account.ImportInvalid", cycle.Error.Code);
    }

    private static AccountingDbContext CreateContext(ICurrentActor actor) =>
        new(
            new DbContextOptionsBuilder<AccountingDbContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString("N"))
                .Options,
            actor,
            TimeProvider.System);

    private sealed class TestActor : ICurrentActor
    {
        public string? UserId => "user-1";
        public string? TenantId => "tenant-1";
        public int? CompanyId => 11;
        public string? MachineName => "tests";
        public bool IsInRole(string role) => false;
    }

    private sealed class PassthroughLocalizer : ILedgerSetupLocalizer
    {
        public string Text(string key) => key;
        public string Format(string key, params object[] arguments) => key;
    }
}
