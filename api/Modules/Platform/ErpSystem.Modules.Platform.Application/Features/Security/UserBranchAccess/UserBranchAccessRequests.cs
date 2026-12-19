namespace ErpSystem.Modules.Platform.Application.Features.Security.UserBranchAccess;

public sealed record GetUserBranchAccessQuery(string UserId) : IQuery<Result<UserBranchAccessResponse>>;

public sealed record ReplaceUserBranchAccessCommand(string UserId, ReplaceUserBranchAccessRequest Request) : ICommand<Result>;

public sealed class ReplaceUserBranchAccessValidator : AbstractValidator<ReplaceUserBranchAccessCommand>
{
    public ReplaceUserBranchAccessValidator()
    {
        RuleFor(command => command.UserId).NotEmpty().MaximumLength(450);
        RuleFor(command => command.Request).NotNull();
        When(command => command.Request is not null, () =>
        {
            RuleFor(command => command.Request.ExpectedRevision).GreaterThanOrEqualTo(0);
            RuleFor(command => command.Request.Mode)
                .NotEmpty()
                .Must(mode => mode is "AllBranches" or "SelectedBranches")
                .WithMessage("Mode must be AllBranches or SelectedBranches.");
            RuleFor(command => command.Request.BranchIds).NotNull();
            When(command => command.Request.Mode == "SelectedBranches", () =>
            {
                RuleFor(command => command.Request.BranchIds)
                    .NotEmpty()
                    .Must(ids => ids is not null && ids.All(id => id > 0) && ids.Distinct().Count() == ids.Count)
                    .WithMessage("Select one or more unique valid branches.");
            });
        });
    }
}

public sealed class GetUserBranchAccessHandler(
    IUserBranchAccessStore store,
    ICurrentActor actor,
    UserBranchAccessErrors errors)
    : IQueryHandler<GetUserBranchAccessQuery, Result<UserBranchAccessResponse>>
{
    public async Task<Result<UserBranchAccessResponse>> Handle(
        GetUserBranchAccessQuery request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(actor.TenantId) ||
            actor.CompanyId is not > 0 ||
            string.IsNullOrWhiteSpace(request.UserId))
        {
            return Result.Failure<UserBranchAccessResponse>(errors.NotFound);
        }

        var response = await store.GetAsync(
            request.UserId,
            actor.TenantId,
            actor.CompanyId.Value,
            cancellationToken);

        return response is null
            ? Result.Failure<UserBranchAccessResponse>(errors.NotFound)
            : Result.Success(response);
    }
}

public sealed class ReplaceUserBranchAccessHandler(
    IUserBranchAccessStore store,
    ICurrentActor actor,
    UserBranchAccessErrors errors)
    : ICommandHandler<ReplaceUserBranchAccessCommand, Result>
{
    public async Task<Result> Handle(
        ReplaceUserBranchAccessCommand command,
        CancellationToken cancellationToken)
    {
        var request = command.Request;
        if (string.IsNullOrWhiteSpace(actor.TenantId) ||
            actor.CompanyId is not > 0 ||
            string.IsNullOrWhiteSpace(command.UserId) ||
            request is null ||
            request.BranchIds is null ||
            request.ExpectedRevision < 0 ||
            request.Mode is not ("AllBranches" or "SelectedBranches"))
        {
            return Result.Failure(errors.Invalid);
        }

        if (request.Mode == "SelectedBranches" &&
            (request.BranchIds.Count == 0 ||
             request.BranchIds.Any(id => id <= 0) ||
             request.BranchIds.Distinct().Count() != request.BranchIds.Count))
        {
            return Result.Failure(errors.Invalid);
        }

        var result = await store.ReplaceAsync(
            command.UserId,
            actor.TenantId,
            actor.CompanyId.Value,
            request,
            cancellationToken);

        return result.IsFailure ? Result.Failure(result.Error) : Result.Success();
    }
}
