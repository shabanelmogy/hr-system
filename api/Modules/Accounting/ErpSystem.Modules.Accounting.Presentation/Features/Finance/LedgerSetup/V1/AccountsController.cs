using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Commands;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.Queries;
using ErpSystem.BuildingBlocks.Application.Common.Paginations;

namespace ErpSystem.Modules.Accounting.Presentation.Features.Finance.LedgerSetup.V1;

[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/accounts")]
[ApiController]
[TenantMember]
public sealed class AccountsController(ISender sender) : ControllerBase
{
    [HttpGet] [HasPermission(AccountingPermissions.ViewAccounts)] public Task<PageResponse<AccountResponse>> List([FromQuery] GetAccountsQuery query, CancellationToken cancellationToken) => sender.Send(query, cancellationToken);
    [HttpGet("code-proposal")] [HasPermission(AccountingPermissions.ViewAccounts)] public async Task<IActionResult> CodeProposal([FromQuery] int? parentAccountId, CancellationToken cancellationToken) { var result = await sender.Send(new GetAccountCodeProposalQuery(parentAccountId), cancellationToken); return result.IsSuccess ? Ok(result.Value) : result.ToProblem(); }
    [HttpPost("onboarding/apply-template")] [HasPermission(AccountingPermissions.CreateAccounts)] public async Task<IActionResult> ApplyTemplate(ApplyCoaTemplateRequest request, CancellationToken cancellationToken) { var result = await sender.Send(new ApplyCoaOnboardingTemplateCommand(request), cancellationToken); return result.IsSuccess ? Ok(result.Value) : result.ToProblem(); }
    [HttpPost("import")] [HasPermission(AccountingPermissions.CreateAccounts)] public async Task<IActionResult> Import(ImportAccountsRequest request, CancellationToken cancellationToken) { var result = await sender.Send(new ImportAccountsCommand(request), cancellationToken); return result.IsSuccess ? Ok(result.Value) : result.ToProblem(); }
    [HttpGet("tree")] [HasPermission(AccountingPermissions.ViewAccounts)] public Task<IReadOnlyList<AccountTreeNodeResponse>> Tree(CancellationToken cancellationToken) => sender.Send(new GetAccountTreeQuery(), cancellationToken);
    [HttpGet("lookup")] [HasPermission(AccountingPermissions.ViewAccounts)] public Task<IReadOnlyList<AccountLookupResponse>> Lookup(CancellationToken cancellationToken) => sender.Send(new GetAccountLookupQuery(), cancellationToken);
    [HttpGet("{id:int}")] [HasPermission(AccountingPermissions.ViewAccounts)] public async Task<IActionResult> Get(int id, CancellationToken cancellationToken) { var result = await sender.Send(new GetAccountByIdQuery(id), cancellationToken); return result.IsSuccess ? Ok(result.Value) : result.ToProblem(); }
    [HttpPost] [HasPermission(AccountingPermissions.CreateAccounts)] public async Task<IActionResult> Create(AccountRequest request, CancellationToken cancellationToken) { var result = await sender.Send(new CreateAccountCommand(request), cancellationToken); return result.IsSuccess ? CreatedAtAction(nameof(Get), new { id = result.Value.Id }, result.Value) : result.ToProblem(); }
    [HttpPut("{id:int}")] [HasPermission(AccountingPermissions.EditAccounts)] public async Task<IActionResult> Update(int id, AccountRequest request, CancellationToken cancellationToken) { var result = await sender.Send(new UpdateAccountCommand(id, request), cancellationToken); return result.IsSuccess ? Ok(result.Value) : result.ToProblem(); }
    [HttpDelete("{id:int}")] [HasPermission(AccountingPermissions.ArchiveAccounts)] public async Task<IActionResult> Archive(int id, RowVersionRequest request, CancellationToken cancellationToken) { var result = await sender.Send(new ArchiveAccountCommand(id, request.RowVersion), cancellationToken); return result.IsSuccess ? NoContent() : result.ToProblem(); }
    [HttpPost("{id:int}/restore")] [HasPermission(AccountingPermissions.RestoreAccounts)] public async Task<IActionResult> Restore(int id, RowVersionRequest request, CancellationToken cancellationToken) { var result = await sender.Send(new RestoreAccountCommand(id, request.RowVersion), cancellationToken); return result.IsSuccess ? Ok(result.Value) : result.ToProblem(); }
}
