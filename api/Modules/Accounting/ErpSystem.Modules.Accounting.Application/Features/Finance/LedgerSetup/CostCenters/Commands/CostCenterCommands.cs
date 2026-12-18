using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Contracts;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Commands;

public sealed record CreateCostCenterCommand(CostCenterMutationRequest Request) : ICommand<Result<CostCenterResponse>>;

public sealed record CreateCostCentersBulkCommand(IReadOnlyList<CostCenterMutationRequest> Requests)
    : ICommand<Result<CostCenterBulkCreateResponse>>;

public sealed record UpdateCostCenterCommand(int Id, CostCenterMutationRequest Request) : ICommand<Result<CostCenterResponse>>;

public sealed record ArchiveCostCenterCommand(int Id) : ICommand<Result>;

public sealed record RestoreCostCenterCommand(int Id) : ICommand<Result>;

public sealed class CostCenterMutationRequestValidator : AbstractValidator<CostCenterMutationRequest>
{
    public CostCenterMutationRequestValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50).Matches("^[A-Za-z0-9._-]+$");
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(200);
        RuleFor(x => x.DescriptionEn).MaximumLength(2000);
        RuleFor(x => x.DescriptionAr).MaximumLength(2000);
        RuleFor(x => x.ParentCostCenterId).GreaterThan(0).When(x => x.ParentCostCenterId.HasValue);
        RuleFor(x => x.ManagerId).GreaterThan(0).When(x => x.ManagerId.HasValue);
    }
}

public sealed class CreateCostCenterCommandValidator : AbstractValidator<CreateCostCenterCommand>
{
    public CreateCostCenterCommandValidator()
    {
        RuleFor(x => x.Request).NotNull().SetValidator(new CostCenterMutationRequestValidator());
    }
}

public sealed class CreateCostCentersBulkCommandValidator : AbstractValidator<CreateCostCentersBulkCommand>
{
    public const int MaximumBatchSize = 100;

    public CreateCostCentersBulkCommandValidator()
    {
        RuleFor(x => x.Requests)
            .NotNull()
            .NotEmpty()
            .Must(requests => requests is { Count: <= MaximumBatchSize });
        RuleForEach(x => x.Requests).SetValidator(new CostCenterMutationRequestValidator());
    }
}

public sealed class UpdateCostCenterCommandValidator : AbstractValidator<UpdateCostCenterCommand>
{
    public UpdateCostCenterCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Request).NotNull().SetValidator(new CostCenterMutationRequestValidator());
    }
}

public sealed class ArchiveCostCenterCommandValidator : AbstractValidator<ArchiveCostCenterCommand>
{
    public ArchiveCostCenterCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
    }
}

public sealed class RestoreCostCenterCommandValidator : AbstractValidator<RestoreCostCenterCommand>
{
    public RestoreCostCenterCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
    }
}

public sealed class CreateCostCenterCommandHandler(ICostCenterStore store)
    : ICommandHandler<CreateCostCenterCommand, Result<CostCenterResponse>>
{
    public Task<Result<CostCenterResponse>> Handle(CreateCostCenterCommand request, CancellationToken cancellationToken) =>
        store.CreateAsync(request.Request, cancellationToken);
}

public sealed class CreateCostCentersBulkCommandHandler(ICostCenterStore store)
    : ICommandHandler<CreateCostCentersBulkCommand, Result<CostCenterBulkCreateResponse>>
{
    public Task<Result<CostCenterBulkCreateResponse>> Handle(
        CreateCostCentersBulkCommand request,
        CancellationToken cancellationToken) =>
        store.CreateBulkAsync(request.Requests, cancellationToken);
}

public sealed class UpdateCostCenterCommandHandler(ICostCenterStore store)
    : ICommandHandler<UpdateCostCenterCommand, Result<CostCenterResponse>>
{
    public Task<Result<CostCenterResponse>> Handle(UpdateCostCenterCommand request, CancellationToken cancellationToken) =>
        store.UpdateAsync(request.Id, request.Request, cancellationToken);
}

public sealed class ArchiveCostCenterCommandHandler(ICostCenterStore store)
    : ICommandHandler<ArchiveCostCenterCommand, Result>
{
    public Task<Result> Handle(ArchiveCostCenterCommand request, CancellationToken cancellationToken) =>
        store.ArchiveAsync(request.Id, cancellationToken);
}

public sealed class RestoreCostCenterCommandHandler(ICostCenterStore store)
    : ICommandHandler<RestoreCostCenterCommand, Result>
{
    public Task<Result> Handle(RestoreCostCenterCommand request, CancellationToken cancellationToken) =>
        store.RestoreAsync(request.Id, cancellationToken);
}
