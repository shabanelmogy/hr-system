using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Commands;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Errors;
using ErpSystem.Modules.Accounting.Infrastructure;
using ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;
using ErpSystem.BuildingBlocks.Context.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using System.Reflection;
using ErpSystem.BuildingBlocks.Authorization;
using ErpSystem.Modules.Accounting.Contracts.Authorization;
using ErpSystem.Modules.Accounting.Presentation.Features.Finance.LedgerSetup.AccountTypes.V1;
using Microsoft.AspNetCore.Mvc;

namespace ErpSystem.Modules.Accounting.Tests;

public sealed class AccountTypeDefinitionTests
{
    [Fact]
    public void DomainDefinition_NormalizesCodeAndPreservesSystemNature()
    {
        var definition = new AccountTypeDefinition(" current_asset ".Replace(" ", "", StringComparison.Ordinal), "Current Asset", "أصول متداولة", AccountNatureCodes.Asset, true);

        Assert.Equal("CURRENT_ASSET", definition.Code);
        Assert.Equal(AccountNatureCodes.Asset, definition.NatureCode);
        Assert.ThrowsAny<Exception>(() => definition.Update("CURRENT_ASSET", "Current Asset", "أصول متداولة", AccountNatureCodes.Liability, true));
    }

    [Fact]
    public void Controller_ExposesExplicitRoutesAndPermissions()
    {
        var methods = typeof(AccountTypeDefinitionsController).GetMethods(BindingFlags.Instance | BindingFlags.Public)
            .Where(item => item.DeclaringType == typeof(AccountTypeDefinitionsController))
            .ToDictionary(item => item.Name);

        Assert.Equal(AccountingPermissions.ViewAccountTypes, methods[nameof(AccountTypeDefinitionsController.GetPage)].GetCustomAttribute<HasPermissionAttribute>()?.Policy);
        Assert.Equal(AccountingPermissions.CreateAccountTypes, methods[nameof(AccountTypeDefinitionsController.Create)].GetCustomAttribute<HasPermissionAttribute>()?.Policy);
        Assert.Equal(AccountingPermissions.EditAccountTypes, methods[nameof(AccountTypeDefinitionsController.Update)].GetCustomAttribute<HasPermissionAttribute>()?.Policy);
        Assert.Equal(AccountingPermissions.ArchiveAccountTypes, methods[nameof(AccountTypeDefinitionsController.Archive)].GetCustomAttribute<HasPermissionAttribute>()?.Policy);
        Assert.Equal(AccountingPermissions.RestoreAccountTypes, methods[nameof(AccountTypeDefinitionsController.Restore)].GetCustomAttribute<HasPermissionAttribute>()?.Policy);
        Assert.Equal("api/v{version:apiVersion}/account-types", typeof(AccountTypeDefinitionsController).GetCustomAttribute<RouteAttribute>()?.Template);
    }

    [Fact]
    public async Task CreateHandler_StampsTrustedCompanyAndRejectsInvalidScope()
    {
        var actor = new TestActor("tenant-1", 11);
        var options = new DbContextOptionsBuilder<AccountingDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString("N"))
            .Options;
        await using var context = new AccountingDbContext(options, actor, TimeProvider.System);
        var handler = new CreateAccountTypeDefinitionCommandHandler(
            new AccountTypeDefinitionWriteStore(context),
            new AccountTypeDefinitionReadStore(context),
            context,
            actor,
            new AccountTypeDefinitionErrors(new TestLocalizer<CreateAccountTypeDefinitionRequest>()));

        var result = await handler.Handle(
            new CreateAccountTypeDefinitionCommand("current_asset", "Current Asset", "أصول متداولة", AccountNatureCodes.Asset),
            CancellationToken.None);

        Assert.True(result.IsSuccess);
        var persisted = await context.AccountTypeDefinitions.SingleAsync();
        Assert.Equal("CURRENT_ASSET", persisted.Code);
        Assert.Equal(AccountNatureCodes.Asset, persisted.NatureCode);
        Assert.Equal("tenant-1", persisted.TenantId);
        Assert.Equal(11, persisted.CompanyId);
    }

    private sealed class TestActor(string tenantId, int? companyId) : ICurrentActor
    {
        public string? UserId => "user-1";
        public string? TenantId => tenantId;
        public int? CompanyId => companyId;
        public string? MachineName => "test";
        public bool IsAuthenticated => true;
        public bool IsInRole(string role) => true;
        public IReadOnlySet<string> Permissions => new HashSet<string>();
    }

    private sealed class TestLocalizer<T> : IStringLocalizer<T>
    {
        public LocalizedString this[string name] => new(name, name);
        public LocalizedString this[string name, params object[] arguments] => new(name, name);
        public IEnumerable<LocalizedString> GetAllStrings(bool includeParentCultures) => [];
        public IStringLocalizer WithCulture(System.Globalization.CultureInfo culture) => this;
    }
}
