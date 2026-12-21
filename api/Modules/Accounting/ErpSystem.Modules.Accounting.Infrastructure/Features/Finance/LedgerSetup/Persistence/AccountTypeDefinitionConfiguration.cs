using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;

public sealed class AccountTypeDefinitionConfiguration : IEntityTypeConfiguration<AccountTypeDefinition>
{
    public void Configure(EntityTypeBuilder<AccountTypeDefinition> builder)
    {
        builder.ToTable("AccountTypeDefinitions");
        LedgerSetupConfigurationSupport.ConfigureCompanyIdentity(builder);
        builder.Property(item => item.Code).HasMaxLength(50).IsRequired();
        builder.Property(item => item.NameEn).HasMaxLength(150).IsRequired();
        builder.Property(item => item.NameAr).HasMaxLength(150).IsRequired();
        builder.Property(item => item.NatureCode).HasMaxLength(30).IsRequired();
        builder.Property(item => item.IsSystem).HasDefaultValue(false).IsRequired();
        builder.HasIndex(item => new { item.TenantId, item.CompanyId, item.Code }).IsUnique();
        builder.HasIndex(item => new { item.TenantId, item.CompanyId, item.NatureCode });
        builder.HasIndex(item => new { item.TenantId, item.CompanyId, item.IsSystem });
        builder.ToTable(table => table.HasCheckConstraint(
            "CK_AccountTypeDefinitions_NatureCode",
            "[NatureCode] IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE', 'OFF_BALANCE')"));
    }
}
