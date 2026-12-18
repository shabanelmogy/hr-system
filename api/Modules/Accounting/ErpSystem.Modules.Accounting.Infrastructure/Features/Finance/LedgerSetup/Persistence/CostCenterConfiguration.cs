using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;

public sealed class CostCenterConfiguration : IEntityTypeConfiguration<CostCenter>
{
    public void Configure(EntityTypeBuilder<CostCenter> builder)
    {
        builder.ToTable("CostCenters");
        LedgerSetupConfigurationSupport.ConfigureCompanyIdentity(builder);
        builder.Property(item => item.CostCenterCode).HasMaxLength(50).IsRequired();
        builder.Property(item => item.NameEn).HasMaxLength(200).IsRequired();
        builder.Property(item => item.NameAr).HasMaxLength(200).IsRequired();
        builder.Property(item => item.DescriptionEn).HasMaxLength(2000);
        builder.Property(item => item.DescriptionAr).HasMaxLength(2000);
        builder.HasIndex(item => new { item.TenantId, item.CompanyId, item.CostCenterCode }).IsUnique();
        builder.HasIndex(item => new { item.TenantId, item.CompanyId, item.NameEn });
        builder.HasIndex(item => new { item.TenantId, item.CompanyId, item.NameAr });

        builder.HasOne(item => item.ParentCostCenter)
            .WithMany(item => item.ChildCostCenters)
            .HasForeignKey(item => new { item.TenantId, item.CompanyId, item.ParentCostCenterId })
            .HasPrincipalKey(item => new { item.TenantId, item.CompanyId, item.Id })
            .OnDelete(DeleteBehavior.Restrict);
    }
}
