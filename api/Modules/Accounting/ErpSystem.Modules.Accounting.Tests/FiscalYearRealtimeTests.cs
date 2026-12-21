using ErpSystem.BuildingBlocks.Application.Common.Realtime;
using ErpSystem.Modules.Accounting.Application.Features.Finance.FiscalYears.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.FiscalYears.Contracts;
using ErpSystem.Modules.Accounting.Domain.Finance.FiscalYears.Enums;
using ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.FiscalYears.Jobs;
using ErpSystem.Modules.Platform.Contracts.Notifications;
using Hangfire;
using Hangfire.Common;
using Hangfire.States;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace ErpSystem.Modules.Accounting.Tests;

public sealed class FiscalYearRealtimeTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task CommittedChange_PublishesOnceAndQueuesNotificationWithSameScope(bool failFirst)
    {
        var jobs = new RecordedJobs();
        var publisher = new Publisher(failFirst);
        var scheduler = new FiscalYearChangeScheduler(jobs, publisher, NullLogger<FiscalYearChangeScheduler>.Instance);
        var year = new FiscalYearDetailResponse(31, "QA", "اختبار", "Test", new(2027, 1, 1), new(2027, 12, 31),
            FiscalPeriodFrequency.Monthly, FiscalYearStatus.Open, true, [], DateTime.UtcNow, null, false, "v");
        var change = new FiscalYearChange(year, "SetCurrent", "tenant", 9, "actor", Guid.NewGuid());

        await scheduler.ScheduleAsync(change);

        Assert.Equal(1, publisher.Attempts);
        var queued = Assert.IsType<FiscalYearChange>(Assert.Single(jobs.Created).Args[0]);
        Assert.Equal(change with { RealtimePublished = !failFirst }, queued);
        await new FiscalYearChangedJob(publisher, publisher).ExecuteAsync(queued, CancellationToken.None);
        Assert.Equal(1, publisher.Notifications);
        var sent = Assert.Single(publisher.Delivered);
        Assert.Equal(change.OperationId, sent.EventId);
        Assert.Equal("fiscal-years", sent.Resource);
        Assert.Equal("31", sent.EntityId);
        Assert.Equal("SetCurrent", sent.Action);
        Assert.Equal(RealtimeAudience.ForCompanyPermission("tenant", 9, "FiscalYears:View"), sent.Audience);
    }

    private sealed class RecordedJobs : IBackgroundJobClient
    {
        public List<Job> Created { get; } = [];
        public string Create(Job job, IState state)
        {
            Created.Add(job);
            return "1";
        }

        public bool ChangeState(string jobId, IState state, string? expectedState) => throw new NotSupportedException();
    }

    private sealed class Publisher(bool failFirst) : IRealtimeEntityPublisher, INotificationPublisher
    {
        public int Attempts { get; private set; }
        public int Notifications { get; private set; }
        public List<RealtimeChangeRequest> Delivered { get; } = [];

        public Task PublishAsync(RealtimeChangeRequest request, CancellationToken cancellationToken = default)
        {
            Attempts++;
            if (failFirst && Attempts == 1) throw new TimeoutException();
            Delivered.Add(request);
            return Task.CompletedTask;
        }

        public Task<NotificationPublishResult> PublishToPermissionAsync(NotificationPublishRequest request,
            CancellationToken cancellationToken = default)
        {
            Notifications++;
            return Task.FromResult(NotificationPublishResult.Success(1));
        }
    }
}
