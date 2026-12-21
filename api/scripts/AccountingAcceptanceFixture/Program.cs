using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using ErpSystem.Modules.Platform.Infrastructure;
using ErpSystem.Modules.Platform.Infrastructure.Identity;
using ErpSystem.Modules.Platform.Application.Tenancy;
using ErpSystem.Modules.Platform.Contracts.Authorization;
using ErpSystem.Modules.Accounting.Infrastructure;
using ErpSystem.Modules.Accounting.Domain.Finance.FiscalYears.Entities;
using ErpSystem.Modules.Accounting.Domain.Finance.FiscalYears.Enums;
using ErpSystem.Modules.Accounting.Contracts.Authorization;
using ErpSystem.Modules.Reporting.Contracts.Authorization;
using ErpSystem.BuildingBlocks.Context.Authentication;

var secrets = JsonSerializer.Deserialize<Dictionary<string,string>>(Console.In.ReadToEnd())!;
var config=JsonDocument.Parse(File.ReadAllText("../../../api/ErpSystem.Api/appsettings.json"),new(){CommentHandling=JsonCommentHandling.Skip,AllowTrailingCommas=true});
var cs=config.RootElement.GetProperty("ConnectionStrings").GetProperty("DefaultConnection").GetString();
var services=new ServiceCollection();
services.AddLogging();
services.AddDbContext<PlatformDbContext>(o=>o.UseSqlServer(cs));
services.AddIdentityCore<PlatformApplicationUser>().AddRoles<PlatformApplicationRole>().AddEntityFrameworkStores<PlatformDbContext>();
await using var provider=services.BuildServiceProvider();
await using var scope=provider.CreateAsyncScope();
var db=scope.ServiceProvider.GetRequiredService<PlatformDbContext>();
var users=scope.ServiceProvider.GetRequiredService<UserManager<PlatformApplicationUser>>();
await using var tx=await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
const string ro="fy-readonly";
var demo=await db.Tenants.SingleAsync(t=>t.Id=="demo" && t.Identifier=="demo" && t.IsActive && t.SubscriptionStatus==2);
if(!await db.Companies.IgnoreQueryFilters().AnyAsync(c=>c.Id==1 && c.CompanyCode=="DEMO" && c.TenantId=="demo") ||
    await db.Companies.IgnoreQueryFilters().AnyAsync(c=>c.TenantId=="demo" && c.CompanyCode.StartsWith("FY-QA-")) ||
    await db.Tenants.AnyAsync(t=>t.Id==ro||t.Identifier==ro) ||
    await db.UserTenantAccesses.IgnoreQueryFilters().CountAsync(t=>t.TenantId=="demo")+secrets.Count-1>demo.MaxUsers)
    throw new InvalidOperationException("Unexpected demo or fixture already present.");
var now=DateTime.UtcNow;
// TenantMember requires the baseline system role as well as the scoped test grants.
var membership = await db.Roles.IgnoreQueryFilters().SingleAsync(role =>
    role.IsSystem && !role.IsDeleted && role.Name == PlatformRoleNames.User);
if (await db.RoleClaims.AnyAsync(claim => claim.RoleId == membership.Id))
    throw new InvalidOperationException("The baseline user role must have no grants for the isolation matrix.");
var tenant=new PlatformTenant(ro,ro,"Accounting QA Read Only",now);
db.Tenants.Add(tenant);
foreach(var pair in new[]{("acc","ledger-setup"),("reporting","analytics")}) {
    if(!await db.TenantSubmoduleEntitlements.IgnoreQueryFilters().AnyAsync(t=>t.TenantId=="demo"&&t.ModuleCode==pair.Item1&&t.SubmoduleCode==pair.Item2)) throw new InvalidOperationException("Missing module");
    db.TenantModuleEntitlements.Add(new(){TenantId=ro,ModuleCode=pair.Item1});
    db.TenantSubmoduleEntitlements.Add(new(){TenantId=ro,ModuleCode=pair.Item1,SubmoduleCode=pair.Item2});
}
var companies=new[]{"A","B","RO"}.Select(s=>new PlatformCompany(s=="RO"?ro:"demo","FY-QA-"+s,"Accounting QA "+s,"اختبار الحسابات "+s,"EGP","Africa/Cairo",now)).ToArray();
db.Companies.AddRange(companies);
await db.SaveChangesAsync();
var owners=new Dictionary<string,string>();
foreach(var key in new[]{"Full","View","Archive","Restore","Open","BeginClosing","Close","Lock","Reopen","SetCurrent","Denied","ReadOnly"}) {
    var name="FY-"+key.ToUpperInvariant();
    var tenantId=key=="ReadOnly"?ro:"demo";
    var role=new PlatformApplicationRole(name){TenantId=tenantId,NormalizedName=users.NormalizeName(name)};
    if(await db.Roles.IgnoreQueryFilters().AnyAsync(r=>r.NormalizedName==role.NormalizedName)) throw new InvalidOperationException("Role collision");
    db.Roles.Add(role);
    string[] perms=key switch{
        "Full" or "ReadOnly"=>[..AccountingPermissions.FiscalYears,ReportingPermissions.ViewCrystalReports],
        "View"=>[AccountingPermissions.ViewFiscalYears],
        "Denied"=>[],
        _=>[AccountingPermissions.ViewFiscalYears,AccountingPermissions.FiscalYears.Single(s=>s=="FiscalYears:"+key)]
    };
    foreach(var permission in perms) db.RoleClaims.Add(new(){RoleId=role.Id,ClaimType=PermissionClaimNames.Permission,ClaimValue=permission});
    var user=new PlatformApplicationUser{UserName=name,Email=name.ToLowerInvariant()+"@example.invalid",FirstName="Accounting QA",LastName=key,EmailConfirmed=true};
    if(await users.FindByEmailAsync(user.Email)!=null) throw new InvalidOperationException("Email collision");
    var result=await users.CreateAsync(user,secrets[name]);
    if(!result.Succeeded) throw new InvalidOperationException(string.Join(",",result.Errors.Select(e=>e.Code)));
    db.UserRoles.Add(new(){UserId=user.Id,RoleId=role.Id});
    db.UserRoles.Add(new(){UserId=user.Id,RoleId=membership.Id});
    db.UserTenantAccesses.Add(new(){UserId=user.Id,TenantId=tenantId,CreatedOn=now,IsDefault=true});
    foreach(var c in companies.Where(c=>c.TenantId==tenantId && (c!=companies[1] || key=="Full")))
        db.UserCompanyAccesses.Add(new(){UserId=user.Id,TenantId=tenantId,CompanyId=c.Id,CreatedOn=now,IsDefault=c!=companies[1]});
    if(key is "Full" or "ReadOnly") owners.Add(tenantId,user.Id);
    await db.SaveChangesAsync();
}
foreach(var c in companies){
    var options=new DbContextOptionsBuilder<AccountingDbContext>().UseSqlServer(db.Database.GetDbConnection()).Options;
    await using var acc=new AccountingDbContext(options,new Actor(owners[c.TenantId],c.TenantId,c.Id));
    await acc.Database.UseTransactionAsync(tx.GetDbTransaction());
    foreach(int y in new[]{2026,2027}){
        var year=new FiscalYear("QA-"+y,"سنة اختبار "+y,"Acceptance year "+y,new(y,1,1),new(y,12,31),FiscalPeriodFrequency.Monthly){TenantId=c.TenantId,CompanyId=c.Id};
        foreach(var period in year.Periods){period.TenantId=c.TenantId;period.CompanyId=c.Id;}
        year.Open();
        if(y==(c==companies[1]?2027:2026))year.MarkCurrent();
        acc.FiscalYears.Add(year);
    }
    await acc.SaveChangesAsync();
    Console.WriteLine($"{c.CompanyCode} {c.Id}: {await acc.FiscalYears.CountAsync()} years, {await acc.FiscalPeriods.CountAsync()} periods");
}
tenant.Update(ro,tenant.Name,true,(int)TenantSubscriptionStatus.Expired,now.AddDays(-60),now.AddDays(-1),null,5,100,null,null,null,"Fiscal Years acceptance only",now);
await db.SaveChangesAsync();
await tx.CommitAsync();
Console.WriteLine("Committed");
record Actor(string? UserId,string? TenantId,int? CompanyId):ICurrentActor;

