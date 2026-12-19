namespace ErpSystem.Modules.Platform.Application.Features.Security.UserBranchAccess;

public sealed class UserBranchAccessErrors(IStringLocalizer<UserBranchAccessErrors> localizer)
{
    public Error NotFound => new("UserBranchAccess.NotFound", localizer["UserBranchAccess.NotFound"], ErrorType.NotFound);
    public Error Invalid => new("UserBranchAccess.Invalid", localizer["UserBranchAccess.Invalid"], ErrorType.Validation);
    public Error Forbidden => new("UserBranchAccess.Forbidden", localizer["UserBranchAccess.Forbidden"], ErrorType.Forbidden);
    public Error Conflict => new("UserBranchAccess.Conflict", localizer["UserBranchAccess.Conflict"], ErrorType.Conflict);
}
