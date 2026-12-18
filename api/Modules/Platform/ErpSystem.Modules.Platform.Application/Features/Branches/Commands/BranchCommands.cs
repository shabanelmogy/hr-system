using ErpSystem.Modules.Platform.Application.Features.Branches.Contracts;

namespace ErpSystem.Modules.Platform.Application.Features.Branches.Commands;

public sealed record CreateBranchCommand(BranchMutationRequest Request) : ICommand<Result<BranchItem>>;

public sealed record CreateBranchesBulkCommand(IReadOnlyList<BranchMutationRequest> Requests)
    : ICommand<Result<BranchBulkCreateResponse>>;

public sealed record UpdateBranchCommand(int Id, BranchMutationRequest Request) : ICommand<Result<BranchItem>>;

public sealed record ArchiveBranchCommand(int Id) : ICommand<Result>;

public sealed record RestoreBranchCommand(int Id) : ICommand<Result>;

public sealed record CloseBranchCommand(int Id, DateOnly ClosedOn) : ICommand<Result<BranchItem>>;

public sealed record ReopenBranchCommand(int Id) : ICommand<Result<BranchItem>>;

public sealed class BranchMutationRequestValidator : AbstractValidator<BranchMutationRequest>
{
    public BranchMutationRequestValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50).Matches("^[A-Za-z0-9._-]+$");
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(200);
        RuleFor(x => x.TimeZoneId).MaximumLength(128);
        RuleFor(x => x.Email).MaximumLength(254);
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Phone).MaximumLength(50);
    }
}

public sealed class CreateBranchCommandValidator : AbstractValidator<CreateBranchCommand>
{
    public CreateBranchCommandValidator()
    {
        RuleFor(x => x.Request).NotNull().SetValidator(new BranchMutationRequestValidator());
    }
}

public sealed class CreateBranchesBulkCommandValidator : AbstractValidator<CreateBranchesBulkCommand>
{
    public const int MaximumBatchSize = 100;

    public CreateBranchesBulkCommandValidator()
    {
        RuleFor(x => x.Requests)
            .NotNull()
            .NotEmpty()
            .Must(requests => requests is { Count: <= MaximumBatchSize });
        RuleForEach(x => x.Requests).SetValidator(new BranchMutationRequestValidator());
    }
}

public sealed class UpdateBranchCommandValidator : AbstractValidator<UpdateBranchCommand>
{
    public UpdateBranchCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Request).NotNull().SetValidator(new BranchMutationRequestValidator());
    }
}

public sealed class ArchiveBranchCommandValidator : AbstractValidator<ArchiveBranchCommand>
{
    public ArchiveBranchCommandValidator() => RuleFor(x => x.Id).GreaterThan(0);
}

public sealed class RestoreBranchCommandValidator : AbstractValidator<RestoreBranchCommand>
{
    public RestoreBranchCommandValidator() => RuleFor(x => x.Id).GreaterThan(0);
}

public sealed class CloseBranchCommandValidator : AbstractValidator<CloseBranchCommand>
{
    public CloseBranchCommandValidator() => RuleFor(x => x.Id).GreaterThan(0);
}

public sealed class ReopenBranchCommandValidator : AbstractValidator<ReopenBranchCommand>
{
    public ReopenBranchCommandValidator() => RuleFor(x => x.Id).GreaterThan(0);
}

public sealed class CreateBranchCommandHandler(IBranchStore store)
    : ICommandHandler<CreateBranchCommand, Result<BranchItem>>
{
    public Task<Result<BranchItem>> Handle(CreateBranchCommand request, CancellationToken cancellationToken) =>
        store.CreateAsync(request.Request, cancellationToken);
}

public sealed class CreateBranchesBulkCommandHandler(IBranchStore store)
    : ICommandHandler<CreateBranchesBulkCommand, Result<BranchBulkCreateResponse>>
{
    public Task<Result<BranchBulkCreateResponse>> Handle(
        CreateBranchesBulkCommand request,
        CancellationToken cancellationToken) =>
        store.CreateBulkAsync(request.Requests, cancellationToken);
}

public sealed class UpdateBranchCommandHandler(IBranchStore store)
    : ICommandHandler<UpdateBranchCommand, Result<BranchItem>>
{
    public Task<Result<BranchItem>> Handle(UpdateBranchCommand request, CancellationToken cancellationToken) =>
        store.UpdateAsync(request.Id, request.Request, cancellationToken);
}

public sealed class ArchiveBranchCommandHandler(IBranchStore store)
    : ICommandHandler<ArchiveBranchCommand, Result>
{
    public Task<Result> Handle(ArchiveBranchCommand request, CancellationToken cancellationToken) =>
        store.ArchiveAsync(request.Id, cancellationToken);
}

public sealed class RestoreBranchCommandHandler(IBranchStore store)
    : ICommandHandler<RestoreBranchCommand, Result>
{
    public Task<Result> Handle(RestoreBranchCommand request, CancellationToken cancellationToken) =>
        store.RestoreAsync(request.Id, cancellationToken);
}

public sealed class CloseBranchCommandHandler(IBranchStore store)
    : ICommandHandler<CloseBranchCommand, Result<BranchItem>>
{
    public Task<Result<BranchItem>> Handle(CloseBranchCommand request, CancellationToken cancellationToken) =>
        store.CloseAsync(request.Id, request.ClosedOn, cancellationToken);
}

public sealed class ReopenBranchCommandHandler(IBranchStore store)
    : ICommandHandler<ReopenBranchCommand, Result<BranchItem>>
{
    public Task<Result<BranchItem>> Handle(ReopenBranchCommand request, CancellationToken cancellationToken) =>
        store.ReopenAsync(request.Id, cancellationToken);
}
