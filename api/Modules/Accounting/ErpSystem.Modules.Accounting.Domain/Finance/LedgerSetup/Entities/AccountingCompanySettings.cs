using static ErpSystem.BuildingBlocks.Domain.Guards.DomainGuard;

namespace ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;

public sealed class AccountingCompanySettings : CompanyAuditableEntity
{
    private AccountingCompanySettings()
    {
    }

    public AccountingCompanySettings(
        int functionalCurrencyId,
        int primaryBookId,
        int? fxGainAccountId = null,
        int? fxLossAccountId = null,
        int? unrealizedFxGainAccountId = null,
        int? unrealizedFxLossAccountId = null,
        int? retainedEarningsAccountId = null,
        int? roundingAccountId = null,
        bool strictImmutableMode = false)
    {
        Change(
            functionalCurrencyId,
            primaryBookId,
            fxGainAccountId,
            fxLossAccountId,
            unrealizedFxGainAccountId,
            unrealizedFxLossAccountId,
            retainedEarningsAccountId,
            roundingAccountId,
            strictImmutableMode);
    }

    public int Id { get; private set; }
    public int FunctionalCurrencyId { get; private set; }
    public Currency FunctionalCurrency { get; private set; } = null!;
    public int PrimaryBookId { get; private set; }
    public Book PrimaryBook { get; private set; } = null!;
    public int? FxGainAccountId { get; private set; }
    public Account? FxGainAccount { get; private set; }
    public int? FxLossAccountId { get; private set; }
    public Account? FxLossAccount { get; private set; }
    public int? UnrealizedFxGainAccountId { get; private set; }
    public Account? UnrealizedFxGainAccount { get; private set; }
    public int? UnrealizedFxLossAccountId { get; private set; }
    public Account? UnrealizedFxLossAccount { get; private set; }
    public int? RetainedEarningsAccountId { get; private set; }
    public Account? RetainedEarningsAccount { get; private set; }
    public int? RoundingAccountId { get; private set; }
    public Account? RoundingAccount { get; private set; }
    public bool StrictImmutableMode { get; private set; }

    public void Change(
        int functionalCurrencyId,
        int primaryBookId,
        int? fxGainAccountId = null,
        int? fxLossAccountId = null,
        int? unrealizedFxGainAccountId = null,
        int? unrealizedFxLossAccountId = null,
        int? retainedEarningsAccountId = null,
        int? roundingAccountId = null,
        bool strictImmutableMode = false)
    {
        FunctionalCurrencyId = Positive(functionalCurrencyId, nameof(functionalCurrencyId));
        PrimaryBookId = Positive(primaryBookId, nameof(primaryBookId));
        FxGainAccountId = PositiveOrNull(fxGainAccountId, nameof(fxGainAccountId));
        FxLossAccountId = PositiveOrNull(fxLossAccountId, nameof(fxLossAccountId));
        UnrealizedFxGainAccountId = PositiveOrNull(unrealizedFxGainAccountId, nameof(unrealizedFxGainAccountId));
        UnrealizedFxLossAccountId = PositiveOrNull(unrealizedFxLossAccountId, nameof(unrealizedFxLossAccountId));
        RetainedEarningsAccountId = PositiveOrNull(retainedEarningsAccountId, nameof(retainedEarningsAccountId));
        RoundingAccountId = PositiveOrNull(roundingAccountId, nameof(roundingAccountId));
        StrictImmutableMode = strictImmutableMode;
    }
}
