using ErpSystem.Modules.Platform.Application.Features.Security.UserBranchAccess;
using MediatR;

namespace ErpSystem.Modules.Platform.Presentation.Features.Security.UserBranchAccess.V1;

[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/user-branch-access")]
[ApiController]
[TenantMember]
public sealed class UserBranchAccessController(ISender sender) : ControllerBase
{
    [HttpGet("{userId}")]
    [HasPermission(PlatformPermissions.ViewUserBranchAccess)]
    [ProducesResponseType(typeof(UserBranchAccessResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Get(string userId, CancellationToken cancellationToken)
    {
        var result = await sender.Send(new GetUserBranchAccessQuery(userId), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : result.ToProblem();
    }

    [HttpPut("{userId}")]
    [HasPermission(PlatformPermissions.EditUserBranchAccess)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Put(
        string userId,
        [FromBody] ReplaceUserBranchAccessRequest request,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new ReplaceUserBranchAccessCommand(userId, request), cancellationToken);
        return result.IsSuccess ? NoContent() : result.ToProblem();
    }
}
