using ErpSystem.BuildingBlocks.Context;
using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.BuildingBlocks.Domain.Exceptions;
using ErpSystem.Modules.HR.Domain.Attendance.Devices.Entities;
using ErpSystem.Modules.HR.Domain.Employees.Entities;
using ErpSystem.Modules.HR.Domain.OrganizationalStructure.Entities;
using ErpSystem.Modules.HR.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.HR.Tests;

public sealed class BranchScopeEnforcementTests
{
    [Fact]
    public async Task RestrictedUser_SeesOnlyAllowedBranchAndOwnerDerivedEntities_AndHidesNullBranch()
    {
        var dbName = Guid.NewGuid().ToString("N");
        var options = new DbContextOptionsBuilder<HrDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        var actor = new TestActor();

        await using (var seed = new HrDbContext(options, actor, TimeProvider.System))
        {
            var dept1 = new Department(1, "D1", "Dept 1", "إدارة 1");
            var dept2 = new Department(2, "D2", "Dept 2", "إدارة 2");
            var deptCentral = new Department(null, "DC", "Central", "مركزية");
            seed.Departments.AddRange(dept1, dept2, deptCentral);
            await seed.SaveChangesAsync();

            var div1 = new Division(dept1.Id, "V1", "Div 1", "قسم 1");
            var div2 = new Division(dept2.Id, "V2", "Div 2", "قسم 2");
            var divCentral = new Division(deptCentral.Id, "VC", "Div Central", "قسم مركزي");
            seed.Divisions.AddRange(div1, div2, divCentral);

            var emp1 = new Employee("E1", "One", "User", new DateOnly(2025, 1, 1));
            var emp2 = new Employee("E2", "Two", "User", new DateOnly(2025, 1, 1));
            seed.Employees.AddRange(emp1, emp2);
            await seed.SaveChangesAsync();

            seed.EmployeeAssignments.AddRange(
                new EmployeeAssignment(emp1.Id, 1, 1, dept1.Id, new DateOnly(2025, 1, 1), true, div1.Id),
                new EmployeeAssignment(emp2.Id, 1, 2, dept2.Id, new DateOnly(2025, 1, 1), true, div2.Id));

            seed.AttendanceDevices.AddRange(
                new AttendanceDevice { Name = "Dev 1", NormalizedName = "DEV 1", ProviderId = "zk", Host = "10.0.0.1", Port = 4370, TimeZoneId = "UTC", BranchId = 1 },
                new AttendanceDevice { Name = "Dev 2", NormalizedName = "DEV 2", ProviderId = "zk", Host = "10.0.0.2", Port = 4370, TimeZoneId = "UTC", BranchId = 2 },
                new AttendanceDevice { Name = "Dev Null", NormalizedName = "DEV NULL", ProviderId = "zk", Host = "10.0.0.3", Port = 4370, TimeZoneId = "UTC", BranchId = null });

            await seed.SaveChangesAsync();
        }

        await using var restricted = new HrDbContext(
            options,
            actor,
            TimeProvider.System,
            new StaticBranchScope(BranchScopeSnapshot.Restricted([1])));

        var departments = await restricted.Departments.Select(d => d.DepartmentCode).ToListAsync();
        Assert.Equal(["D1"], departments);

        var divisions = await restricted.Divisions.Select(d => d.DivisionCode).ToListAsync();
        Assert.Equal(["V1"], divisions);

        var employees = await restricted.Employees.Select(e => e.EmployeeNumber).ToListAsync();
        Assert.Equal(["E1"], employees);

        var devices = await restricted.AttendanceDevices.Select(d => d.Name).ToListAsync();
        Assert.Equal(["Dev 1"], devices);

        // D-014: creating a company-level (BranchId = null) department is forbidden for restricted users.
        restricted.Departments.Add(new Department(null, "DX", "Blocked Central", "مركزي محظور"));
        await Assert.ThrowsAsync<BranchScopeViolationException>(() => restricted.SaveChangesAsync());
        restricted.ChangeTracker.Clear();

        // Cross-branch transfer from allowed branch (1) to disallowed branch (2) is forbidden.
        var dept = await restricted.Departments.SingleAsync(d => d.DepartmentCode == "D1");
        dept.MoveToBranch(2);
        await Assert.ThrowsAsync<BranchScopeViolationException>(() => restricted.SaveChangesAsync());
        restricted.ChangeTracker.Clear();

        // AllBranches user still sees everything including BranchId = null.
        await using var allBranches = new HrDbContext(
            options,
            actor,
            TimeProvider.System,
            new StaticBranchScope(BranchScopeSnapshot.AllBranches));
        Assert.Equal(3, await allBranches.Departments.CountAsync());
        Assert.Equal(3, await allBranches.AttendanceDevices.CountAsync());
    }

    private sealed class TestActor : ICurrentActor
    {
        public string? UserId => "actor";
        public string? TenantId => "tenant";
        public int? CompanyId => 1;
    }

    private sealed class StaticBranchScope(BranchScopeSnapshot snapshot) : ICurrentBranchScope
    {
        public bool IsAllBranches => snapshot.IsAllBranches;
        public IReadOnlyCollection<int> AllowedBranchIds => snapshot.AllowedBranchIds;
        public bool Allows(int? branchId) => snapshot.Allows(branchId);
    }
}
