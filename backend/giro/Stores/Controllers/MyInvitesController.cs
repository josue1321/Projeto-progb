using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace giro.Stores.Controllers;

[ApiController]
[Authorize]
[Route("api/invites")]
public class MyInvitesController(IInviteService invites) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<MyInviteDto>>> ListMine() =>
        await invites.ListMineAsync(User.GetUserId());

    [HttpPost("{inviteId:int}/accept")]
    public async Task<ActionResult<MyStoreDto>> Accept(int inviteId)
    {
        var result = await invites.AcceptAsync(User.GetUserId(), inviteId);
        return result.Succeeded ? Ok(result.Store) : Fail(result);
    }

    [HttpPost("{inviteId:int}/decline")]
    public async Task<IActionResult> Decline(int inviteId)
    {
        var result = await invites.DeclineAsync(User.GetUserId(), inviteId);
        return result.Succeeded ? NoContent() : Fail(result);
    }

    private ActionResult Fail(InviteResult result) => result.Error switch
    {
        InviteError.NotFound => NotFound(new { message = "Invite not found." }),
        InviteError.NotPending => Conflict(new { message = result.Detail }),
        InviteError.AlreadyMember => Conflict(new { message = result.Detail }),
        _ => StatusCode(StatusCodes.Status500InternalServerError),
    };
}
