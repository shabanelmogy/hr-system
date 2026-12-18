using ErpSystem.Modules.Platform.Domain.Companies.Entities;

namespace ErpSystem.Modules.Platform.Infrastructure.Features.Branches;

/// <summary>Company-scoped branch persistence configuration in schema "platform".</summary>
public sealed class BranchConfiguration : IEntityTypeConfiguration<Branch>
{
    public void Configure(EntityTypeBuilder<Branch> builder)
    {
        builder.ToTable("Branches", PlatformDbContext.Schema);
        builder.HasKey(branch => branch.Id);
        builder.HasAlternateKey(branch => new { branch.TenantId, branch.CompanyId, branch.Id });

        builder.Property(branch => branch.TenantId).HasMaxLength(32).IsRequired();
        builder.Property(branch => branch.CompanyId).IsRequired();
        builder.Property(branch => branch.BranchCode).HasMaxLength(50).IsRequired();
        builder.Property(branch => branch.NameEn).HasMaxLength(200).IsRequired();
        builder.Property(branch => branch.NameAr).HasMaxLength(200).IsRequired();
        builder.Property(branch => branch.TimeZoneId).HasMaxLength(128).IsRequired();
        builder.Property(branch => branch.Email).HasMaxLength(254);
        builder.Property(branch => branch.Phone).HasMaxLength(50);
        builder.Property(branch => branch.RowVersion).IsRowVersion().IsConcurrencyToken();

        builder.HasIndex(branch => new { branch.TenantId, branch.CompanyId, branch.BranchCode }).IsUnique();
        builder.HasIndex(branch => new { branch.TenantId, branch.CompanyId, branch.NameEn }).IsUnique();
        builder.HasIndex(branch => new { branch.TenantId, branch.CompanyId, branch.NameAr }).IsUnique();

        builder.HasOne<PlatformCompany>()
            .WithMany()
            .HasForeignKey(branch => new { branch.TenantId, branch.CompanyId })
            .HasPrincipalKey(company => new { company.TenantId, company.Id })
            .OnDelete(DeleteBehavior.Restrict);
    }
}
