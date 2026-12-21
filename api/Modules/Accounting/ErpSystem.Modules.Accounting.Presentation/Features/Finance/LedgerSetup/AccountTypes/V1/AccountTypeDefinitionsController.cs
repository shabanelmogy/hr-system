using ErpSystem.BuildingBlocks.Application.Common.Paginations;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Commands;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Queries;
using MediatR;

namespace ErpSystem.Modules.Accounting.Presentation.Features.Finance.LedgerSetup.AccountTypes.V1;

[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/account-types")]
[ApiController]
[TenantMember]
public sealed class AccountTypeDefinitionsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [HasPermission(AccountingPermissions.ViewAccountTypes)]
    [ProducesResponseType(typeof(PageResponse<AccountTypeDefinitionResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPage([FromQuery] GetAccountTypeDefinitionsQuery query, CancellationToken cancellationToken) =>
        Ok(await sender.Send(query, cancellationToken));

    [HttpGet("lookup")]
    [HasPermission(AccountingPermissions.ViewAccountTypes)]
    [ProducesResponseType(typeof(IReadOnlyList<AccountTypeDefinitionLookupResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLookup(CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetAccountTypeDefinitionLookupQuery(), cancellationToken));

    [HttpGet("{id:int}")]
    [HasPermission(AccountingPermissions.ViewAccountTypes)]
    [ProducesResponseType(typeof(AccountTypeDefinitionResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetById(int id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new GetAccountTypeDefinitionByIdQuery(id), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPost]
    [HasPermission(AccountingPermissions.CreateAccountTypes)]
    [ProducesResponseType(typeof(AccountTypeDefinitionResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create(CreateAccountTypeDefinitionRequest request, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new CreateAccountTypeDefinitionCommand(request.Code, request.NameEn, request.NameAr, request.NatureCode), cancellationToken);
        return result.IsSuccess
            ? CreatedAtAction(nameof(GetById), new { id = result.Value.Id, version = "1.0" }, result.Value)
            : result.ToProblem();
    }

    [HttpPut("{id:int}")]
    [HasPermission(AccountingPermissions.EditAccountTypes)]
    [ProducesResponseType(typeof(AccountTypeDefinitionResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Update(int id, UpdateAccountTypeDefinitionRequest request, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new UpdateAccountTypeDefinitionCommand(id, request.Code, request.NameEn, request.NameAr, request.NatureCode, request.RowVersion), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpDelete("{id:int}")]
    [HasPermission(AccountingPermissions.ArchiveAccountTypes)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Archive(int id, [FromBody] AccountTypeDefinitionConcurrencyRequest request, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new ArchiveAccountTypeDefinitionCommand(id, request.RowVersion), cancellationToken);
        return result.IsSuccess ? NoContent() : result.ToProblem();
    }

    [HttpPost("{id:int}/restore")]
    [HasPermission(AccountingPermissions.RestoreAccountTypes)]
    [ProducesResponseType(typeof(AccountTypeDefinitionResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Restore(int id, [FromBody] AccountTypeDefinitionConcurrencyRequest request, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new RestoreAccountTypeDefinitionCommand(id, request.RowVersion), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }
}
