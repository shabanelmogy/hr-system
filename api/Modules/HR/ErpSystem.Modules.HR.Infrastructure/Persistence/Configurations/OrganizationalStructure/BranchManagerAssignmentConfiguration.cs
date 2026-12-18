using ErpSystem.Modules.HR.Domain.OrganizationalStructure.Entities;

namespace ErpSystem.Modules.HR.Infrastructure.Persistence.Configurations.OrganizationalStructure;

/// <summary>HR-owned branch manager mapping keyed by scalar Platform BranchId.</summary>
public sealed class BranchManagerAssignmentConfiguration : IEntityTypeConfiguration<BranchManagerAssignment>
{
    public void Configure(EntityTypeBuilder<BranchManagerAssignment> builder)
    {
        builder.ToTable("BranchManagerAssignments");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.TenantId, x.CompanyId, x.BranchId }).IsUnique();

        builder.HasOne(x => x.ManagerEmployee)
            .WithMany()
            .HasForeignKey(x => new { x.TenantId, x.CompanyId, x.ManagerEmployeeId })
            .HasPrincipalKey(employee => new { employee.TenantId, employee.CompanyId, employee.Id })
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
