using ErpSystem.BuildingBlocks.Application.Common.Realtime;
using ErpSystem.Modules.Accounting.Application.Features.Finance.FiscalYears.Abstractions;
using ErpSystem.Modules.Platform.Contracts.Notifications;
using ErpSystem.Modules.Accounting.Domain.Finance.FiscalYears.Entities;
using Hangfire;
using Microsoft.Extensions.Logging;

namespace ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.FiscalYears.Jobs;

[AutomaticRetry(Attempts = 5, OnAttemptsExceeded = AttemptsExceededAction.Fail)]
public sealed class FiscalYearChangedJob(INotificationPublisher notificationPublisher, IRealtimeEntityPublisher realtimePublisher)
{
    public async Task ExecuteAsync(FiscalYearChange request, CancellationToken cancellationToken)
    {
        var parameters = new Dictionary<string, string>
        {
            ["Code"] = request.FiscalYear.Code,
            ["NameAr"] = request.FiscalYear.NameAr,
            ["NameEn"] = request.FiscalYear.NameEn
        };
        var notification = NotificationPublishRequestFactory.Create(
            AccountingPermissions.ViewFiscalYears,
            "Finance",
            nameof(FiscalYear),
            "FiscalYears",
            request.Action,
            parameters,
            request.FiscalYear.Id.ToString(CultureInfo.InvariantCulture),
            "/finance/ledger-setup/fiscal-years",
            request.ActorUserId,
            request.OperationId,
            request.TenantId,
            request.CompanyId);
        var result = await notificationPublisher.PublishToPermissionAsync(notification, cancellationToken);
        if (result.IsFailure) throw new InvalidOperationException($"Fiscal year notification failed: {result.Error.Code}");

        if (!request.RealtimePublished)
            await realtimePublisher.PublishAsync(ToRealtimeRequest(request), cancellationToken);
    }

    internal static RealtimeChangeRequest ToRealtimeRequest(FiscalYearChange request) =>
        RealtimeChangeRequest.For<FiscalYear>(
            RealtimeAudience.ForCompanyPermission(request.TenantId, request.CompanyId, AccountingPermissions.ViewFiscalYears),
            request.Action,
            request.FiscalYear.Id.ToString(CultureInfo.InvariantCulture),
            request.OperationId);
}

public sealed class FiscalYearChangeScheduler(
    IBackgroundJobClient jobs,
    IRealtimeEntityPublisher realtimePublisher,
    ILogger<FiscalYearChangeScheduler> logger) : IFiscalYearChangeScheduler
{
    private static readonly Action<ILogger, Guid, Exception?> PublishDeferred =
        LoggerMessage.Define<Guid>(LogLevel.Warning, new EventId(1, nameof(PublishDeferred)),
            "Deferring fiscal year realtime event {OperationId} to the notification job.");

    public async Task ScheduleAsync(FiscalYearChange change)
    {
        // The transaction has already committed. A different Hangfire worker may
        // own no connections to the clients of this API instance.
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(2));
        try
        {
            await realtimePublisher.PublishAsync(FiscalYearChangedJob.ToRealtimeRequest(change), timeout.Token);
            change = change with { RealtimePublished = true };
        }
        catch (Exception error)
        {
            PublishDeferred(logger, change.OperationId, error);
        }

        jobs.Enqueue<FiscalYearChangedJob>(job => job.ExecuteAsync(change, CancellationToken.None));
    }
}
