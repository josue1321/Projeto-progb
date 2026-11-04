using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace giro.Stores.Controllers;

[ApiController]
[Authorize]
[Route("api/stores/{storeId:int}/invites")]
public class StoreInvitesController(IInviteService invites, IAuthorizationService authorization)
    : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.MembersView)]
    public async Task<ActionResult<List<InviteDto>>> List(int storeId) =>
        await invites.ListForStoreAsync(storeId);

    [HttpPost]
    [Authorize(Policy = Permissions.MembersManage)]
    public async Task<ActionResult<InviteDto>> Create(int storeId, CreateInviteDto dto)
    {
        var isAdmin = (await authorization.AuthorizeAsync(User, Policies.StoreAdmin)).Succeeded;
        var result = await invites.CreateAsync(storeId, User.GetUserId(), dto, isAdmin);

        return result.Succeeded
            ? Created($"api/stores/{storeId}/invites/{result.Invite!.Id}", result.Invite)
            : Fail(result);
    }

    [HttpDelete("{inviteId:int}")]
    [Authorize(Policy = Permissions.MembersManage)]
    public async Task<IActionResult> Revoke(int storeId, int inviteId)
    {
        var result = await invites.RevokeAsync(storeId, inviteId);
        return result.Succeeded ? NoContent() : Fail(result);
    }

    private ActionResult Fail(InviteResult result) => result.Error switch
    {
        InviteError.InvalidRole => BadRequest(new { message = result.Detail }),
        InviteError.Forbidden => StatusCode(StatusCodes.Status403Forbidden, new { message = result.Detail }),
        InviteError.AlreadyMember => Conflict(new { message = result.Detail }),
        InviteError.AlreadyInvited => Conflict(new { message = result.Detail }),
        InviteError.NotFound => NotFound(new { message = result.Detail }),
        _ => StatusCode(StatusCodes.Status500InternalServerError),
    };
}
