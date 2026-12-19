namespace ErpSystem.Modules.Platform.Application.Features.Security.UserBranchAccess;

public sealed record UserBranchAccessBranchItem(
    int BranchId,
    string Code,
    string NameEn,
    string NameAr,
    bool IsActive);

public sealed record UserBranchAccessResponse(
    string UserId,
    string UserName,
    int CompanyId,
    string CompanyName,
    string Mode,
    IReadOnlyList<int> SelectedBranchIds,
    int Revision,
    IReadOnlyList<UserBranchAccessBranchItem> AvailableBranches);

public sealed record ReplaceUserBranchAccessRequest(
    string Mode,
    IReadOnlyList<int> BranchIds,
    int ExpectedRevision);

public sealed record UserBranchAccessMutation(bool Changed, int Revision);

public interface IUserBranchAccessStore
{
    Task<UserBranchAccessResponse?> GetAsync(
        string userId,
        string tenantId,
        int companyId,
        CancellationToken cancellationToken = default);

    Task<Result<UserBranchAccessMutation>> ReplaceAsync(
        string userId,
        string tenantId,
        int companyId,
        ReplaceUserBranchAccessRequest request,
        CancellationToken cancellationToken = default);
}
