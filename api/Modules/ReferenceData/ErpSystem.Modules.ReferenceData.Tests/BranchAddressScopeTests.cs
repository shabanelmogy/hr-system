using ErpSystem.BuildingBlocks.Context;
using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.BuildingBlocks.Domain.Exceptions;
using ErpSystem.Modules.ReferenceData.Domain.GeographicalInformation.Addresses.Entities;
using ErpSystem.Modules.ReferenceData.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.ReferenceData.Tests;

public sealed class BranchAddressScopeTests
{
    [Fact]
    public async Task RestrictedUser_SeesAndWritesOnlyAllowedBranchAddresses()
    {
        var dbName = Guid.NewGuid().ToString("N");
        var options = new DbContextOptionsBuilder<ReferenceDataDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        var actor = new TestActor();

        await using (var seed = new ReferenceDataDbContext(options, actor, TimeProvider.System))
        {
            seed.BranchAddresses.AddRange(
                new BranchAddress(1, 10, 1, AddressPurpose.WorkLocation, true),
                new BranchAddress(1, 20, 2, AddressPurpose.WorkLocation, true));
            await seed.SaveChangesAsync();
        }

        await using var restricted = new ReferenceDataDbContext(
            options,
            actor,
            TimeProvider.System,
            new StaticBranchScope(BranchScopeSnapshot.Restricted([10])));

        var visible = await restricted.BranchAddresses.ToListAsync();
        Assert.Single(visible);
        Assert.Equal(10, visible[0].BranchId);

        restricted.BranchAddresses.Add(new BranchAddress(1, 20, 3, AddressPurpose.Other, false));
        await Assert.ThrowsAsync<BranchScopeViolationException>(() => restricted.SaveChangesAsync());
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
