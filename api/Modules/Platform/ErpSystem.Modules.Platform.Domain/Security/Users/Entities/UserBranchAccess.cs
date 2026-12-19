namespace ErpSystem.Modules.Platform.Domain.Security.Users.Entities;

public enum UserBranchAccessMode
{
    AllBranches = 0,
    SelectedBranches = 1
}

/// <summary>Company-scoped branch access policy for one tenant user.</summary>
public sealed class UserBranchAccess : ErpSystem.BuildingBlocks.Domain.Abstractions.ICompanyScoped
{
    private readonly List<UserBranchAccessBranch> _branches = [];

    private UserBranchAccess() { }

    public UserBranchAccess(string tenantId, int companyId, string userId)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(tenantId);
        ArgumentException.ThrowIfNullOrWhiteSpace(userId);
        if (tenantId.Length > 32 || userId.Length > 450)
            throw new ArgumentException("The scope identifier is too long.");
        if (companyId <= 0)
            throw new ArgumentOutOfRangeException(nameof(companyId));

        TenantId = tenantId;
        CompanyId = companyId;
        UserId = userId;
        Mode = UserBranchAccessMode.AllBranches;
    }

    public int Id { get; private set; }
    public string TenantId { get; private set; } = string.Empty;
    public int CompanyId { get; private set; }
    public string UserId { get; private set; } = string.Empty;
    public UserBranchAccessMode Mode { get; private set; } = UserBranchAccessMode.AllBranches;
    public int Revision { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public IReadOnlyCollection<UserBranchAccessBranch> Branches => _branches;

    string ErpSystem.BuildingBlocks.Domain.Abstractions.ITenantScoped.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    int ErpSystem.BuildingBlocks.Domain.Abstractions.ICompanyScoped.CompanyId
    {
        get => CompanyId;
        set => CompanyId = value;
    }

    public bool Replace(
        UserBranchAccessMode mode,
        IReadOnlyCollection<int> branchIds,
        int expectedRevision)
    {
        ArgumentNullException.ThrowIfNull(branchIds);
        if (!Enum.IsDefined(mode))
            throw new ArgumentOutOfRangeException(nameof(mode), "Unsupported branch access mode.");
        if (expectedRevision != Revision)
            throw new InvalidOperationException("The user branch access policy changed. Reload and try again.");

        int[] desired;
        if (mode == UserBranchAccessMode.AllBranches)
        {
            desired = [];
        }
        else
        {
            if (branchIds.Any(id => id <= 0))
                throw new ArgumentException("Branch identifiers must be positive.", nameof(branchIds));
            desired = branchIds.Distinct().Order().ToArray();
            if (desired.Length == 0)
                throw new ArgumentException("At least one branch must be selected in SelectedBranches mode.", nameof(branchIds));
        }

        var current = _branches.Select(item => item.BranchId).Order().ToArray();
        if (Mode == mode && current.SequenceEqual(desired))
            return false;

        Mode = mode;
        _branches.Clear();
        _branches.AddRange(desired.Select(branchId => new UserBranchAccessBranch(branchId)));
        Revision = checked(Revision + 1);
        return true;
    }
}

public sealed class UserBranchAccessBranch
{
    private UserBranchAccessBranch() { }
    internal UserBranchAccessBranch(int branchId) => BranchId = branchId;
    public int Id { get; private set; }
    public int BranchId { get; private set; }
}
