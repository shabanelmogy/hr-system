using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Commands;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Queries;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Enums;
using ErpSystem.Modules.Accounting.Infrastructure;
using ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.Accounting.Tests;

public sealed class AccountDeterminationTests : IDisposable
{
    private readonly Actor actor = new();
    private readonly LedgerSetupErrors errors = new(new Localizer());
    private readonly AccountingDbContext db;
    private readonly AccountMappingStore mappings;
    private readonly PostingProfileStore profiles;
    private readonly Book book = new("MAIN", "الرئيسي", "Main");
    private readonly Account summary = MakeAccount("10", false);
    private readonly Account cash = MakeAccount("101", true);
    private readonly Account bank = MakeAccount("102", true);
    private static readonly DateOnly Start = new(2026, 1, 1);

    public AccountDeterminationTests()
    {
        db = new AccountingDbContext(new DbContextOptionsBuilder<AccountingDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options, actor, TimeProvider.System);
        mappings = new(db);
        profiles = new(db);
        db.AddRange(book, summary, cash, bank);
        db.SaveChanges();
    }

    public void Dispose() => db.Dispose();

    [Fact]
    public async Task ArchivedAccountsAndParentsAreNotPostingTargets()
    {
        cash.IsDeleted = true;
        var child = new Account("10201", "فرعي", "Child", AccountType.Asset, bank.Id, true,
            ManualPostingPolicy.Allowed, AccountCurrencyPolicy.Any, null);
        db.Accounts.Add(child);
        await db.SaveChangesAsync();

        var mapping = new CreateAccountMappingCommandHandler(mappings, db, actor, errors);
        var profile = new CreatePostingProfileCommandHandler(profiles, db, actor, errors);
        foreach (var account in new[] { cash, bank })
        {
            Assert.Equal("Accounting.Account.NotPostable", (await mapping.Handle(new(Mapping(account)), default)).Error.Code);
            Assert.Equal("Accounting.Account.NotPostable", (await profile.Handle(new(Profile(account)), default)).Error.Code);
        }
        Assert.True((await mapping.Handle(new(Mapping(child)), default)).IsSuccess);
        book.IsDeleted = true;
        await db.SaveChangesAsync();
        var preview = await new ResolveAccountPreviewQueryHandler(profiles, actor, errors)
            .Handle(new(new(book.Id, "CASH", Start, null)), default);
        Assert.Equal("Accounting.Book.InvalidReference", preview.Error.Code);
    }

    [Fact]
    public async Task ProfileEditExcludesSelfButCannotExtendIntoAnotherVersion()
    {
        var create = new CreatePostingProfileCommandHandler(profiles, db, actor, errors);
        var first = Profile(cash) with { EffectiveTo = Start };
        var saved = (await create.Handle(new(first), default)).Value;
        var next = Profile(bank) with { Version = 2, EffectiveFrom = Start.AddDays(1) };
        Assert.True((await create.Handle(new(next), default)).IsSuccess);
        var edit = first with { RowVersion = saved.RowVersion, Priority = 5 };
        var update = new UpdatePostingProfileCommandHandler(profiles, db, actor, errors);
        var overlap = await update.Handle(new(saved.Id, edit with { EffectiveTo = next.EffectiveFrom }), default);
        Assert.Equal("Accounting.PostingProfile.VersionConflict", overlap.Error.Code);
        Assert.True((await update.Handle(new(saved.Id, edit), default)).IsSuccess);
    }

    [Fact]
    public async Task SummaryCannotBeAssignedOnCreateOrEdit()
    {
        var createMapping = new CreateAccountMappingCommandHandler(mappings, db, actor, errors);
        var createProfile = new CreatePostingProfileCommandHandler(profiles, db, actor, errors);
        var badMapping = await createMapping.Handle(new(Mapping(summary)), default);
        var badProfile = await createProfile.Handle(new(Profile(summary)), default);
        Assert.Equal("Accounting.Account.NotPostable", badMapping.Error.Code);
        Assert.Equal("Accounting.Account.NotPostable", badProfile.Error.Code);
        Assert.Empty(db.AccountMappings);
        Assert.Empty(db.PostingProfiles);
        var mapping = (await createMapping.Handle(new(Mapping(cash)), default)).Value;
        var profile = (await createProfile.Handle(new(Profile(bank)), default)).Value;
        var editMapping = new UpdateAccountMappingCommandHandler(mappings, db, actor, errors);
        var editProfile = new UpdatePostingProfileCommandHandler(profiles, db, actor, errors);
        Assert.True((await editMapping.Handle(new(mapping.Id, Mapping(summary) with { RowVersion = mapping.RowVersion }), default)).IsFailure);
        Assert.True((await editProfile.Handle(new(profile.Id, Profile(summary) with { RowVersion = profile.RowVersion }), default)).IsFailure);
        Assert.Equal(cash.Id, (await db.AccountMappings.SingleAsync()).AccountId);
        Assert.Equal(bank.Id, (await db.PostingProfiles.SingleAsync()).AccountId);
    }

    [Fact]
    public async Task EffectiveRangesAreInclusiveAndUpdatesExcludeOnlyTheCurrentMapping()
    {
        var create = new CreateAccountMappingCommandHandler(mappings, db, actor, errors);
        var first = Mapping(cash) with { EffectiveTo = Start.AddDays(9) };
        var saved = (await create.Handle(new(first), default)).Value;
        var overlap = Mapping(bank) with { PurposeCode = " cash ", SourceReferenceId = " ", EffectiveFrom = Start.AddDays(9) };
        Assert.Equal("Accounting.AccountMapping.Overlap", (await create.Handle(new(overlap), default)).Error.Code);
        Assert.True((await create.Handle(new(overlap with { EffectiveFrom = Start.AddDays(10) }), default)).IsSuccess);
        Assert.True((await create.Handle(new(Mapping(bank) with { PurposeCode = "BANK" }), default)).IsSuccess);
        var update = new UpdateAccountMappingCommandHandler(mappings, db, actor, errors);
        var edit = first with { RowVersion = saved.RowVersion };
        Assert.True((await update.Handle(new(saved.Id, edit with { EffectiveTo = null }), default)).IsFailure);
        Assert.True((await update.Handle(new(saved.Id, edit), default)).IsSuccess);
        Assert.Equal(cash.Id, (await Preview(Start.AddDays(9))).AccountId);
        Assert.Equal(bank.Id, (await Preview(Start.AddDays(10))).AccountId);
    }

    [Fact]
    public async Task ProfilesOverrideDefaultsEvenAtZeroAndEqualTopProfilesBlock()
    {
        var create = new CreatePostingProfileCommandHandler(profiles, db, actor, errors);
        await new CreateAccountMappingCommandHandler(mappings, db, actor, errors).Handle(new(Mapping(cash)), default);
        Assert.Equal(AccountResolutionStatus.Missing, (await Preview(Start.AddDays(-1))).Status);
        Assert.Equal(cash.Id, (await Preview(Start)).AccountId);
        var rule = Profile(bank) with { Priority = 0, EffectiveTo = Start.AddDays(10) };
        Assert.True((await create.Handle(new(rule), default)).IsSuccess);
        Assert.Equal(bank.Id, (await Preview(Start)).AccountId);
        Assert.Equal(cash.Id, (await Preview(Start.AddDays(11))).AccountId);
        Assert.True((await create.Handle(new(rule with { Version = 2 }), default)).IsFailure);
        Assert.True((await create.Handle(new(rule with { Version = 2, EffectiveFrom = Start.AddDays(11), EffectiveTo = null }), default)).IsSuccess);
        Assert.True((await create.Handle(new(Profile(cash) with { Code = "HIGH" }), default)).IsSuccess);
        Assert.Equal(cash.Id, (await Preview(Start)).AccountId);
        Assert.True((await create.Handle(new(Profile(bank) with { Code = "TIE" }), default)).IsSuccess);
        var tied = await Preview(Start);
        Assert.Equal(AccountResolutionStatus.Ambiguous, tied.Status);
        Assert.Null(tied.AccountId);
        Assert.Equal(2, tied.Candidates.Count);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task InvalidatedWinnerCannotResolveOrFallBack(bool useProfile)
    {
        await new CreateAccountMappingCommandHandler(mappings, db, actor, errors)
            .Handle(new(Mapping(useProfile ? cash : bank)), default);
        if (useProfile)
            await new CreatePostingProfileCommandHandler(profiles, db, actor, errors).Handle(new(Profile(bank)), default);
        Assert.Equal(bank.Id, (await Preview(Start)).AccountId);
        bank.Update(bank.Code, bank.NameAr, bank.NameEn, bank.AccountType, null, false,
            bank.ManualPostingPolicy, bank.CurrencyPolicy, null);
        await db.SaveChangesAsync();
        var result = await new ResolveAccountPreviewQueryHandler(profiles, actor, errors)
            .Handle(new(new(book.Id, "cash", Start, null)), default);
        Assert.Equal("Accounting.Account.NotPostable", result.Error.Code);
    }

    private async Task<ResolveAccountPreviewResponse> Preview(DateOnly date) =>
        (await new ResolveAccountPreviewQueryHandler(profiles, actor, errors)
            .Handle(new(new(book.Id, "cash", date, null)), default)).Value;

    private AccountMappingRequest Mapping(Account account) =>
        new(book.Id, "CASH", AccountMappingSourceType.Company, null, account.Id, Start, null, null);

    private PostingProfileRequest Profile(Account account) =>
        new(book.Id, "PP", "نقدي", "Cash", "CASH", PostingProfileContextType.Company, null, account.Id, 10, 1, Start, null, null);

    private static Account MakeAccount(string code, bool posting) =>
        new(code, "حساب", "Account", AccountType.Asset, null, posting, ManualPostingPolicy.Allowed, AccountCurrencyPolicy.Any, null);

    private sealed class Actor : ICurrentActor
    {
        public string? UserId => "tester";
        public string? TenantId => "tenant-1";
        public int? CompanyId => 11;
        public string? MachineName => "tests";
        public bool IsInRole(string role) => false;
    }

    private sealed class Localizer : ILedgerSetupLocalizer
    {
        public string Text(string key) => key;
        public string Format(string key, params object[] arguments) => key;
    }
}
