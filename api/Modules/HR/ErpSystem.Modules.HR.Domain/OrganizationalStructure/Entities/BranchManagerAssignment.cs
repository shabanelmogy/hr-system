using ErpSystem.BuildingBlocks.Domain.Entities;
using ErpSystem.Modules.HR.Domain.Employees.Entities;
using static ErpSystem.BuildingBlocks.Domain.Guards.DomainGuard;

namespace ErpSystem.Modules.HR.Domain.OrganizationalStructure.Entities;

/// <summary>HR-owned assignment of an employee manager to a Platform branch identity.</summary>
public sealed class BranchManagerAssignment : CompanyAuditableEntity, ErpSystem.BuildingBlocks.Domain.Abstractions.IBranchScoped
{
    private BranchManagerAssignment()
    {
    }

    public BranchManagerAssignment(int branchId, int? managerEmployeeId = null)
    {
        BranchId = Positive(branchId, nameof(branchId));
        ManagerEmployeeId = PositiveOrNull(managerEmployeeId, nameof(managerEmployeeId));
    }

    public int Id { get; private set; }
    public int BranchId { get; private set; }
    public int? ManagerEmployeeId { get; private set; }
    public Employee? ManagerEmployee { get; private set; }

    public void AssignManager(int? managerEmployeeId) =>
        ManagerEmployeeId = PositiveOrNull(managerEmployeeId, nameof(managerEmployeeId));
}
