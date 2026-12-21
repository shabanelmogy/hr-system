using ErpSystem.Modules.Accounting.Application.Features.Finance.FiscalYears.Contracts;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.FiscalYears.Abstractions;

public interface IFiscalYearChangeScheduler
{
    Task ScheduleAsync(FiscalYearChange change);
}

public sealed record FiscalYearChange(
    FiscalYearDetailResponse FiscalYear,
    string Action,
    string TenantId,
    int CompanyId,
    string? ActorUserId,
    Guid OperationId)
{
    // Older queued jobs have no flag and still publish their change.
    public bool RealtimePublished { get; init; }
}
