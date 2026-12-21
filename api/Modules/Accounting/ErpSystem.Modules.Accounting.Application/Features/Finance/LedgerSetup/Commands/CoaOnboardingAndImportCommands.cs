using ErpSystem.BuildingBlocks.Domain.Exceptions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Contracts;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Enums;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Commands;

public sealed record ApplyCoaOnboardingTemplateCommand(ApplyCoaTemplateRequest Data)
    : ICommand<Result<ApplyCoaTemplateResponse>>;

public sealed class ApplyCoaOnboardingTemplateCommandValidator
    : AbstractValidator<ApplyCoaOnboardingTemplateCommand>
{
    public ApplyCoaOnboardingTemplateCommandValidator()
    {
        RuleFor(item => item.Data).NotNull();
        RuleFor(item => item.Data.Template).IsInEnum();
    }
}

public sealed record ImportAccountsCommand(ImportAccountsRequest Data)
    : ICommand<Result<ImportAccountsResponse>>;

public sealed class ImportAccountsCommandValidator
    : AbstractValidator<ImportAccountsCommand>
{
    public ImportAccountsCommandValidator()
    {
        RuleFor(item => item.Data).NotNull();
        RuleFor(item => item.Data.Rows).NotNull().NotEmpty().Must(rows => rows.Count <= 1000)
            .WithMessage("Import batch must contain between 1 and 1000 account rows.");
        RuleForEach(item => item.Data.Rows).ChildRules(row =>
        {
            row.RuleFor(item => item.Code).NotEmpty().MaximumLength(50);
            row.RuleFor(item => item.NameAr).NotEmpty().MaximumLength(200);
            row.RuleFor(item => item.NameEn).NotEmpty().MaximumLength(200);
            row.RuleFor(item => item.ParentCode).MaximumLength(50).When(item => item.ParentCode is not null);
            row.RuleFor(item => item.AccountType).IsInEnum();
            row.RuleFor(item => item.ManualPostingPolicy).IsInEnum();
            row.RuleFor(item => item.CurrencyPolicy).IsInEnum();
            row.RuleFor(item => item.SpecificCurrencyCode).MaximumLength(3).When(item => item.SpecificCurrencyCode is not null);
        });
    }
}

internal sealed record TemplateAccountSeed(
    string Code,
    string NameAr,
    string NameEn,
    string? ParentCode,
    AccountType AccountType,
    bool AllowPosting,
    string? PurposeKey = null,
    string? SettingsRole = null);

internal sealed record TemplateJournalSeed(
    string Code,
    string NameAr,
    string NameEn,
    string CategoryCode,
    string NumberPrefix);

public sealed class ApplyCoaOnboardingTemplateCommandHandler(
    IAccountOnboardingStore store,
    IAccountingUnitOfWork unitOfWork,
    ICurrentActor actor,
    TimeProvider timeProvider,
    LedgerSetupErrors errors)
    : ICommandHandler<ApplyCoaOnboardingTemplateCommand, Result<ApplyCoaTemplateResponse>>
{
    private static readonly TemplateJournalSeed[] StarterJournals =
    [
        new("GEN", "يومية عامة", "General Journal", "GENERAL", "JV-"),
        new("SAL", "يومية المبيعات", "Sales Journal", "SALES", "SJ-"),
        new("PUR", "يومية المشتريات", "Purchases Journal", "PURCHASES", "PJ-"),
        new("CSH", "يومية الصندوق", "Cash Journal", "CASH", "CJ-"),
        new("BNK", "يومية البنك", "Bank Journal", "BANK", "BJ-"),
        new("FXD", "يومية فروق العملة", "FX Differences Journal", "FX", "FX-")
    ];

    public async Task<Result<ApplyCoaTemplateResponse>> Handle(
        ApplyCoaOnboardingTemplateCommand request,
        CancellationToken cancellationToken)
    {
        if (!LedgerSetupCommandSupport.Scope(actor, out var tenantId, out var companyId))
            return Result.Failure<ApplyCoaTemplateResponse>(errors.ScopeRequired);

        var data = request.Data;
        return await unitOfWork.ExecuteAtomicallyAsync(
            [
                LedgerSetupCommandSupport.CompanyResource("Accounts", tenantId, companyId),
                LedgerSetupCommandSupport.CompanyResource("Books", tenantId, companyId),
                LedgerSetupCommandSupport.CompanyResource("Journals", tenantId, companyId),
                LedgerSetupCommandSupport.CompanyResource("AccountMappings", tenantId, companyId),
                LedgerSetupCommandSupport.CompanyResource("Settings", tenantId, companyId)
            ],
            async token =>
            {
                var hasAccounts = await store.HasActiveAccountsAsync(token);
                if (data.Template != CoaOnboardingTemplate.Blank && hasAccounts)
                    return Result.Failure<ApplyCoaTemplateResponse>(errors.ChartAlreadyInitialized);

                var book = await store.GetPrimaryBookAsync(token);
                if (book is null)
                {
                    book = new Book("MAIN", "الدفتر الرئيسي", "Primary Book")
                    {
                        TenantId = tenantId,
                        CompanyId = companyId
                    };
                    store.AddBook(book);
                    await unitOfWork.SaveChangesAsync(token);
                }

                var accountsCreated = 0;
                var createdByCode = new Dictionary<string, Account>(StringComparer.OrdinalIgnoreCase);
                var seeds = data.Template switch
                {
                    CoaOnboardingTemplate.EgyptStandard => BuildEgyptStandard(),
                    CoaOnboardingTemplate.SaudiStandard => BuildSaudiStandard(),
                    _ => []
                };

                if (seeds.Count > 0)
                {
                    var remaining = seeds.ToList();
                    while (remaining.Count > 0)
                    {
                        var layer = remaining
                            .Where(item => item.ParentCode is null || createdByCode.ContainsKey(item.ParentCode))
                            .ToList();
                        if (layer.Count == 0)
                            return Result.Failure<ApplyCoaTemplateResponse>(
                                errors.ImportValidationFailed("Template hierarchy could not be resolved."));

                        foreach (var seed in layer)
                        {
                            var parentId = seed.ParentCode is null ? (int?)null : createdByCode[seed.ParentCode].Id;
                            var account = new Account(
                                seed.Code,
                                seed.NameAr,
                                seed.NameEn,
                                seed.AccountType,
                                parentId,
                                seed.AllowPosting,
                                ManualPostingPolicy.Allowed,
                                AccountCurrencyPolicy.Any,
                                null)
                            {
                                TenantId = tenantId,
                                CompanyId = companyId
                            };
                            store.AddAccount(account);
                            createdByCode[seed.Code] = account;
                            accountsCreated++;
                            remaining.Remove(seed);
                        }

                        await unitOfWork.SaveChangesAsync(token);
                    }
                }

                var journalsCreated = 0;
                if (data.SeedStarterJournals)
                {
                    var existingJournalCodes = await store.GetExistingJournalCodesAsync(book.Id, token);
                    foreach (var journalSeed in StarterJournals)
                    {
                        if (existingJournalCodes.Contains(journalSeed.Code))
                            continue;
                        var journal = new JournalDefinition(
                            book.Id,
                            journalSeed.Code,
                            journalSeed.NameAr,
                            journalSeed.NameEn,
                            journalSeed.CategoryCode,
                            journalSeed.NumberPrefix,
                            6,
                            JournalNumberingResetPolicy.FiscalYear)
                        {
                            TenantId = tenantId,
                            CompanyId = companyId
                        };
                        store.AddJournal(journal);
                        journalsCreated++;
                    }
                    if (journalsCreated > 0)
                        await unitOfWork.SaveChangesAsync(token);
                }

                var mappingsCreated = 0;
                if (data.SeedDefaultMappings && createdByCode.Count > 0)
                {
                    var existingPurposes = await store.GetExistingMappingPurposesAsync(book.Id, token);
                    var today = DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime);
                    foreach (var seed in seeds.Where(item => !string.IsNullOrEmpty(item.PurposeKey)))
                    {
                        var purpose = seed.PurposeKey!;
                        if (existingPurposes.Contains(purpose))
                            continue;
                        var mapping = new AccountMapping(
                            book.Id,
                            purpose,
                            AccountMappingSourceType.Company,
                            null,
                            createdByCode[seed.Code].Id,
                            today,
                            null)
                        {
                            TenantId = tenantId,
                            CompanyId = companyId
                        };
                        store.AddMapping(mapping);
                        existingPurposes.Add(purpose);
                        mappingsCreated++;
                    }
                    if (mappingsCreated > 0)
                        await unitOfWork.SaveChangesAsync(token);
                }

                var settingsUpdated = false;
                var preferredCurrencyCode = data.Template == CoaOnboardingTemplate.SaudiStandard ? "SAR" : "EGP";
                var settings = await store.GetSettingsForUpdateAsync(token);

                int? RoleId(string role)
                {
                    var match = seeds.FirstOrDefault(item => item.SettingsRole == role);
                    return match is not null && createdByCode.TryGetValue(match.Code, out var acc) ? acc.Id : null;
                }

                if (settings is null)
                {
                    var currency = await store.GetPreferredFunctionalCurrencyAsync(preferredCurrencyCode, token);
                    if (currency is not null)
                    {
                        var createdSettings = new AccountingCompanySettings(
                            currency.Id,
                            book.Id,
                            RoleId("FxGain"),
                            RoleId("FxLoss"),
                            RoleId("UnrealizedFxGain"),
                            RoleId("UnrealizedFxLoss"),
                            RoleId("RetainedEarnings"),
                            RoleId("Rounding"),
                            strictImmutableMode: false)
                        {
                            TenantId = tenantId,
                            CompanyId = companyId
                        };
                        store.AddSettings(createdSettings);
                        await unitOfWork.SaveChangesAsync(token);
                        settingsUpdated = true;
                    }
                }
                else if (createdByCode.Count > 0)
                {
                    var fxGain = settings.FxGainAccountId ?? RoleId("FxGain");
                    var fxLoss = settings.FxLossAccountId ?? RoleId("FxLoss");
                    var uFxGain = settings.UnrealizedFxGainAccountId ?? RoleId("UnrealizedFxGain");
                    var uFxLoss = settings.UnrealizedFxLossAccountId ?? RoleId("UnrealizedFxLoss");
                    var retained = settings.RetainedEarningsAccountId ?? RoleId("RetainedEarnings");
                    var rounding = settings.RoundingAccountId ?? RoleId("Rounding");
                    if (fxGain != settings.FxGainAccountId ||
                        fxLoss != settings.FxLossAccountId ||
                        uFxGain != settings.UnrealizedFxGainAccountId ||
                        uFxLoss != settings.UnrealizedFxLossAccountId ||
                        retained != settings.RetainedEarningsAccountId ||
                        rounding != settings.RoundingAccountId)
                    {
                        settings.Change(
                            settings.FunctionalCurrencyId,
                            settings.PrimaryBookId,
                            fxGain,
                            fxLoss,
                            uFxGain,
                            uFxLoss,
                            retained,
                            rounding,
                            settings.StrictImmutableMode);
                        await unitOfWork.SaveChangesAsync(token);
                        settingsUpdated = true;
                    }
                }

                return Result.Success(new ApplyCoaTemplateResponse(
                    data.Template,
                    accountsCreated,
                    journalsCreated,
                    mappingsCreated,
                    settingsUpdated));
            },
            cancellationToken);
    }

    private static IReadOnlyList<TemplateAccountSeed> BuildCommonTail() =>
    [
        new("3", "حقوق الملكية", "Equity", null, AccountType.Equity, false),
        new("31", "رأس المال والاحتياطيات", "Capital and Reserves", "3", AccountType.Equity, false),
        new("3101", "رأس المال المدفوع", "Share Capital", "31", AccountType.Equity, true),
        new("3102", "الأرباح المحتجزة", "Retained Earnings", "31", AccountType.Equity, true, "RETAINED_EARNINGS", "RetainedEarnings"),
        new("3103", "أرباح/خسائر الفترة الحالية", "Current Year Profit/Loss", "31", AccountType.Equity, true),

        new("4", "الإيرادات", "Revenue", null, AccountType.Revenue, false),
        new("41", "إيرادات النشاط", "Operating Revenue", "4", AccountType.Revenue, false),
        new("4101", "إيرادات المبيعات", "Sales Revenue", "41", AccountType.Revenue, true, "SALES_REVENUE"),
        new("42", "إيرادات أخرى", "Other Income", "4", AccountType.Revenue, false),
        new("4201", "أرباح فروق عملة محققة", "Realized FX Gain", "42", AccountType.Revenue, true, "FX_GAIN", "FxGain"),
        new("4202", "أرباح فروق عملة غير محققة", "Unrealized FX Gain", "42", AccountType.Revenue, true, null, "UnrealizedFxGain"),

        new("5", "المصروفات", "Expenses", null, AccountType.Expense, false),
        new("51", "تكلفة المبيعات", "Cost of Sales", "5", AccountType.Expense, false),
        new("5101", "تكلفة البضاعة المباعة", "Cost of Goods Sold", "51", AccountType.Expense, true, "COGS"),
        new("52", "مصروفات تشغيلية وإدارية", "Operating & Admin Expenses", "5", AccountType.Expense, false),
        new("5201", "الرواتب والأجور", "Salaries and Wages", "52", AccountType.Expense, true),
        new("5202", "الإيجارات والمرافق", "Rent and Utilities", "52", AccountType.Expense, true),
        new("5203", "مصروف إهلاك الأصول", "Depreciation Expense", "52", AccountType.Expense, true),
        new("53", "مصروفات أخرى وفروق عملة", "Other Expenses & FX", "5", AccountType.Expense, false),
        new("5301", "خسائر فروق عملة محققة", "Realized FX Loss", "53", AccountType.Expense, true, "FX_LOSS", "FxLoss"),
        new("5302", "خسائر فروق عملة غير محققة", "Unrealized FX Loss", "53", AccountType.Expense, true, null, "UnrealizedFxLoss"),
        new("5303", "فروق تقريب", "Rounding Differences", "53", AccountType.Expense, true, "ROUNDING", "Rounding")
    ];

    private static IReadOnlyList<TemplateAccountSeed> BuildEgyptStandard() =>
    [
        new("1", "الأصول", "Assets", null, AccountType.Asset, false),
        new("11", "الأصول المتداولة", "Current Assets", "1", AccountType.Asset, false),
        new("1101", "النقدية وما في حكمها", "Cash and Cash Equivalents", "11", AccountType.Asset, false),
        new("110101", "الخزينة الرئيسية", "Main Cash", "1101", AccountType.Asset, true, "CASH"),
        new("110102", "البنك الأهلي / حساب جاري", "Bank Current Account", "1101", AccountType.Asset, true, "BANK"),
        new("1102", "العملاء وأوراق القبض", "Accounts Receivable", "11", AccountType.Asset, true, "AR"),
        new("1103", "المخزون", "Inventory", "11", AccountType.Asset, true),
        new("1104", "ضريبة القيمة المضافة - مدخلات", "VAT Input (Egypt)", "11", AccountType.Asset, true, "VAT_INPUT"),
        new("12", "الأصول غير المتداولة", "Non-Current Assets", "1", AccountType.Asset, false),
        new("1201", "الأصول الثابتة بالصافي", "Property, Plant & Equipment", "12", AccountType.Asset, true),

        new("2", "الالتزامات", "Liabilities", null, AccountType.Liability, false),
        new("21", "الالتزامات المتداولة", "Current Liabilities", "2", AccountType.Liability, false),
        new("2101", "الموردون وأوراق الدفع", "Accounts Payable", "21", AccountType.Liability, true, "AP"),
        new("2102", "ضريبة القيمة المضافة - مخرجات", "VAT Output (Egypt)", "21", AccountType.Liability, true, "VAT_OUTPUT"),
        new("2103", "ضرائب مستحقة وخصم وإضافة", "Withholding & Accrued Taxes", "21", AccountType.Liability, true),
        new("2104", "مصروفات مستحقة", "Accrued Expenses", "21", AccountType.Liability, true),
        .. BuildCommonTail()
    ];

    private static IReadOnlyList<TemplateAccountSeed> BuildSaudiStandard() =>
    [
        new("1", "الأصول", "Assets", null, AccountType.Asset, false),
        new("11", "الأصول المتداولة", "Current Assets", "1", AccountType.Asset, false),
        new("1101", "النقدية وما في حكمها", "Cash and Cash Equivalents", "11", AccountType.Asset, false),
        new("110101", "الصندوق الرئيسي", "Main Cash", "1101", AccountType.Asset, true, "CASH"),
        new("110102", "الحساب البنكي الجاري", "Bank Current Account", "1101", AccountType.Asset, true, "BANK"),
        new("1102", "الذمم المدينة (العملاء)", "Accounts Receivable", "11", AccountType.Asset, true, "AR"),
        new("1103", "المخزون", "Inventory", "11", AccountType.Asset, true),
        new("1104", "ضريبة القيمة المضافة - مدخلات", "VAT Input (KSA)", "11", AccountType.Asset, true, "VAT_INPUT"),
        new("12", "الأصول غير المتداولة", "Non-Current Assets", "1", AccountType.Asset, false),
        new("1201", "الممتلكات والآلات والمعدات", "Property, Plant & Equipment", "12", AccountType.Asset, true),

        new("2", "الالتزامات", "Liabilities", null, AccountType.Liability, false),
        new("21", "الالتزامات المتداولة", "Current Liabilities", "2", AccountType.Liability, false),
        new("2101", "الذمم الدائنة (الموردون)", "Accounts Payable", "21", AccountType.Liability, true, "AP"),
        new("2102", "ضريبة القيمة المضافة - مخرجات", "VAT Output (KSA)", "21", AccountType.Liability, true, "VAT_OUTPUT"),
        new("2103", "مخصص الزكاة وضريبة الدخل", "Zakat & Income Tax Provision", "21", AccountType.Liability, true),
        new("2104", "مصروفات مستحقة", "Accrued Expenses", "21", AccountType.Liability, true),
        .. BuildCommonTail()
    ];
}

public sealed class ImportAccountsCommandHandler(
    IAccountOnboardingStore store,
    IAccountingUnitOfWork unitOfWork,
    ICurrentActor actor,
    LedgerSetupErrors errors)
    : ICommandHandler<ImportAccountsCommand, Result<ImportAccountsResponse>>
{
    public async Task<Result<ImportAccountsResponse>> Handle(
        ImportAccountsCommand request,
        CancellationToken cancellationToken)
    {
        if (!LedgerSetupCommandSupport.Scope(actor, out var tenantId, out var companyId))
            return Result.Failure<ImportAccountsResponse>(errors.ScopeRequired);

        var rows = request.Data.Rows;
        return await unitOfWork.ExecuteAtomicallyAsync(
            [
                LedgerSetupCommandSupport.CompanyResource("Accounts", tenantId, companyId),
                LedgerSetupCommandSupport.CompanyResource("Currencies", tenantId, companyId)
            ],
            async token =>
            {
                var normalized = rows.Select(row => new
                {
                    Code = row.Code.Trim().ToUpperInvariant(),
                    NameAr = row.NameAr.Trim(),
                    NameEn = row.NameEn.Trim(),
                    ParentCode = string.IsNullOrWhiteSpace(row.ParentCode)
                        ? null
                        : row.ParentCode.Trim().ToUpperInvariant(),
                    row.AccountType,
                    row.AllowPosting,
                    row.ManualPostingPolicy,
                    row.CurrencyPolicy,
                    SpecificCurrencyCode = string.IsNullOrWhiteSpace(row.SpecificCurrencyCode)
                        ? null
                        : row.SpecificCurrencyCode.Trim().ToUpperInvariant()
                }).ToList();
                Result<ImportAccountsResponse> Failure(int index, string? code, string? field, string message) =>
                    Result.Failure<ImportAccountsResponse>(errors.ImportValidationFailed(
                        message,
                        [new ImportAccountDiagnostic(index + 2, code, field, message)]));

                var duplicateInBatch = normalized
                    .GroupBy(item => item.Code, StringComparer.OrdinalIgnoreCase)
                    .FirstOrDefault(group => group.Count() > 1);
                if (duplicateInBatch is not null)
                {
                    var index = normalized.FindIndex(item => string.Equals(item.Code, duplicateInBatch.Key, StringComparison.OrdinalIgnoreCase));
                    return Failure(index, duplicateInBatch.Key, nameof(ImportAccountRowRequest.Code), $"Duplicate account code in import batch: {duplicateInBatch.Key}.");
                }

                var batchCodes = normalized.Select(item => item.Code).ToHashSet(StringComparer.OrdinalIgnoreCase);
                var lookupCodes = batchCodes
                    .Concat(normalized.Where(item => item.ParentCode is not null).Select(item => item.ParentCode!))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToArray();

                var existingByCode = await store.GetAccountsByCodesAsync(lookupCodes, token);
                var existingConflictIndex = normalized.FindIndex(item => existingByCode.ContainsKey(item.Code));
                if (existingConflictIndex >= 0)
                {
                    var existingConflict = normalized[existingConflictIndex];
                    return Failure(existingConflictIndex, existingConflict.Code, nameof(ImportAccountRowRequest.Code), $"Account code already exists: {existingConflict.Code}.");
                }

                var currenciesByCode = await store.GetActiveCurrencyIdsByCodesAsync(token);
                var batchParentCodes = normalized
                    .Where(item => item.ParentCode is not null)
                    .Select(item => item.ParentCode!)
                    .ToHashSet(StringComparer.OrdinalIgnoreCase);

                foreach (var (row, index) in normalized.Select((row, index) => (row, index)))
                {
                    if (row.AllowPosting && batchParentCodes.Contains(row.Code))
                        return Failure(index, row.Code, nameof(ImportAccountRowRequest.AllowPosting), $"Account '{row.Code}' cannot allow posting because it has imported child accounts.");

                    if (row.ParentCode is not null)
                    {
                        if (string.Equals(row.ParentCode, row.Code, StringComparison.OrdinalIgnoreCase))
                            return Failure(index, row.Code, nameof(ImportAccountRowRequest.ParentCode), $"Account '{row.Code}' cannot be its own parent.");

                        if (existingByCode.TryGetValue(row.ParentCode, out var existingParent))
                        {
                            if (existingParent.IsDeleted)
                                return Failure(index, row.Code, nameof(ImportAccountRowRequest.ParentCode), $"Parent account '{row.ParentCode}' is archived.");
                            if (existingParent.AllowPosting)
                                return Failure(index, row.Code, nameof(ImportAccountRowRequest.ParentCode), $"Parent account '{row.ParentCode}' allows posting and cannot have children.");
                        }
                        else if (!batchCodes.Contains(row.ParentCode))
                        {
                            return Failure(index, row.Code, nameof(ImportAccountRowRequest.ParentCode), $"Parent account '{row.ParentCode}' was not found for '{row.Code}'.");
                        }
                    }

                    if (row.CurrencyPolicy == AccountCurrencyPolicy.SpecificCurrency)
                    {
                        if (row.SpecificCurrencyCode is null || !currenciesByCode.ContainsKey(row.SpecificCurrencyCode))
                            return Failure(index, row.Code, nameof(ImportAccountRowRequest.SpecificCurrencyCode), $"Currency '{row.SpecificCurrencyCode}' for account '{row.Code}' was not found.");
                    }
                }

                var resolvedAccounts = new Dictionary<string, Account>(existingByCode, StringComparer.OrdinalIgnoreCase);
                var remaining = normalized.ToList();
                var createdEntities = new List<Account>(normalized.Count);

                while (remaining.Count > 0)
                {
                    var layer = remaining
                        .Where(item => item.ParentCode is null || resolvedAccounts.ContainsKey(item.ParentCode))
                        .ToList();
                    if (layer.Count == 0)
                    {
                        var index = normalized.FindIndex(item => remaining.Contains(item));
                        return Failure(index < 0 ? 0 : index, null, nameof(ImportAccountRowRequest.ParentCode), "Import batch contains a circular parent-child relationship.");
                    }

                    foreach (var row in layer)
                    {
                        var parentId = row.ParentCode is null ? (int?)null : resolvedAccounts[row.ParentCode].Id;
                        int? currencyId = row.CurrencyPolicy == AccountCurrencyPolicy.SpecificCurrency && row.SpecificCurrencyCode is not null
                            ? currenciesByCode[row.SpecificCurrencyCode]
                            : null;
                        var entity = new Account(
                            row.Code,
                            row.NameAr,
                            row.NameEn,
                            row.AccountType,
                            parentId,
                            row.AllowPosting,
                            row.ManualPostingPolicy,
                            row.CurrencyPolicy,
                            currencyId)
                        {
                            TenantId = tenantId,
                            CompanyId = companyId
                        };
                        store.AddAccount(entity);
                        resolvedAccounts[row.Code] = entity;
                        createdEntities.Add(entity);
                        remaining.Remove(row);
                    }

                    await unitOfWork.SaveChangesAsync(token);
                }

                return Result.Success(new ImportAccountsResponse(
                    createdEntities.Count,
                    createdEntities.Select(LedgerSetupProjectionForApplication.Account).ToArray(),
                    []));
            },
            cancellationToken);
    }
}
