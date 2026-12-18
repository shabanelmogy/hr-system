using ErpSystem.BuildingBlocks.Application.Common.Paginations;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Commands;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Queries;

namespace ErpSystem.Modules.Accounting.Presentation.Features.Finance.LedgerSetup.CostCenters.V1;

[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/cost-centers")]
[ApiController]
[TenantMember]
public sealed class CostCentersController(ISender sender) : ControllerBase
{
    [HttpGet]
    [HasPermission(AccountingPermissions.ViewCostCenters)]
    [ProducesResponseType(typeof(PageResponse<CostCenterResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPage(
        [FromQuery] GetCostCentersQuery query,
        CancellationToken cancellationToken) =>
        Ok(await sender.Send(query, cancellationToken));

    [HttpGet("lookup")]
    [HasPermission(AccountingPermissions.ViewCostCenters)]
    [ProducesResponseType(typeof(IReadOnlyList<CostCenterLookupResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLookup(CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetCostCenterLookupQuery(), cancellationToken));

    [HttpGet("{id:int}")]
    [HasPermission(AccountingPermissions.ViewCostCenters)]
    [ProducesResponseType(typeof(CostCenterResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new GetCostCenterByIdQuery(id), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPost]
    [HasPermission(AccountingPermissions.CreateCostCenters)]
    [ProducesResponseType(typeof(CostCenterResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create(
        [FromBody] CostCenterMutationRequest request,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new CreateCostCenterCommand(request), cancellationToken);
        return result.IsSuccess
            ? CreatedAtAction(nameof(GetById), new { id = result.Value.Id, version = "1.0" }, result.Value)
            : result.ToProblem();
    }

    /// <summary>Creates up to 100 cost centers atomically.</summary>
    [HttpPost("bulk")]
    [HasPermission(AccountingPermissions.CreateCostCenters)]
    [ProducesResponseType(typeof(CostCenterBulkCreateResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateBulk(
        [FromBody] CostCenterBulkCreateRequest request,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new CreateCostCentersBulkCommand(request.Items), cancellationToken);
        return result.IsSuccess ? StatusCode(StatusCodes.Status201Created, result.Value) : result.ToProblem();
    }

    [HttpPut("{id:int}")]
    [HasPermission(AccountingPermissions.EditCostCenters)]
    [ProducesResponseType(typeof(CostCenterResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] CostCenterMutationRequest request,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new UpdateCostCenterCommand(id, request), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpDelete("{id:int}")]
    [HasPermission(AccountingPermissions.ArchiveCostCenters)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Archive(int id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new ArchiveCostCenterCommand(id), cancellationToken);
        return result.IsSuccess ? NoContent() : result.ToProblem();
    }

    [HttpPost("{id:int}/restore")]
    [HasPermission(AccountingPermissions.RestoreCostCenters)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Restore(int id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new RestoreCostCenterCommand(id), cancellationToken);
        return result.IsSuccess ? NoContent() : result.ToProblem();
    }
}
