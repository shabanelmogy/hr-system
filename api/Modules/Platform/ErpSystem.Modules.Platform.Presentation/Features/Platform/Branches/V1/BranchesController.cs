using ErpSystem.BuildingBlocks.Application.Common.Paginations;
using ErpSystem.Modules.Platform.Application.Features.Branches.Commands;
using ErpSystem.Modules.Platform.Application.Features.Branches.Contracts;
using ErpSystem.Modules.Platform.Application.Features.Branches.Queries;
using MediatR;

namespace ErpSystem.Modules.Platform.Presentation.Features.Platform.Branches.V1;

[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/branches")]
[ApiController]
[TenantMember]
public sealed class BranchesController(ISender sender) : ControllerBase
{
    [HttpGet]
    [HasPermission(PlatformPermissions.ViewBranches)]
    [ProducesResponseType(typeof(PageResponse<BranchItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPage(
        [FromQuery] GetBranchesQuery query,
        CancellationToken cancellationToken) =>
        Ok(await sender.Send(query, cancellationToken));

    [HttpGet("lookup")]
    [ProducesResponseType(typeof(IReadOnlyList<BranchLookupItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLookup(CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetBranchLookupQuery(), cancellationToken));

    [HttpGet("{id:int}")]
    [HasPermission(PlatformPermissions.ViewBranches)]
    [ProducesResponseType(typeof(BranchItem), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new GetBranchByIdQuery(id), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPost]
    [HasPermission(PlatformPermissions.CreateBranches)]
    [ProducesResponseType(typeof(BranchItem), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create(
        [FromBody] BranchMutationRequest request,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new CreateBranchCommand(request), cancellationToken);
        return result.IsSuccess
            ? CreatedAtAction(nameof(GetById), new { id = result.Value.Id, version = "1.0" }, result.Value)
            : result.ToProblem();
    }

    /// <summary>Creates up to 100 branches atomically.</summary>
    [HttpPost("bulk")]
    [HasPermission(PlatformPermissions.CreateBranches)]
    [ProducesResponseType(typeof(BranchBulkCreateResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateBulk(
        [FromBody] BranchBulkCreateRequest request,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new CreateBranchesBulkCommand(request.Items), cancellationToken);
        return result.IsSuccess ? StatusCode(StatusCodes.Status201Created, result.Value) : result.ToProblem();
    }

    [HttpPut("{id:int}")]
    [HasPermission(PlatformPermissions.EditBranches)]
    [ProducesResponseType(typeof(BranchItem), StatusCodes.Status200OK)]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] BranchMutationRequest request,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new UpdateBranchCommand(id, request), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpDelete("{id:int}")]
    [HasPermission(PlatformPermissions.ArchiveBranches)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Archive(int id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new ArchiveBranchCommand(id), cancellationToken);
        return result.IsSuccess ? NoContent() : result.ToProblem();
    }

    [HttpPost("{id:int}/restore")]
    [HasPermission(PlatformPermissions.RestoreBranches)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Restore(int id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new RestoreBranchCommand(id), cancellationToken);
        return result.IsSuccess ? NoContent() : result.ToProblem();
    }

    [HttpPost("{id:int}/close")]
    [HasPermission(PlatformPermissions.EditBranches)]
    [ProducesResponseType(typeof(BranchItem), StatusCodes.Status200OK)]
    public async Task<IActionResult> Close(
        int id,
        [FromBody] CloseBranchRequest request,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new CloseBranchCommand(id, request.ClosedOn), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPost("{id:int}/reopen")]
    [HasPermission(PlatformPermissions.EditBranches)]
    [ProducesResponseType(typeof(BranchItem), StatusCodes.Status200OK)]
    public async Task<IActionResult> Reopen(int id, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new ReopenBranchCommand(id), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }
}
