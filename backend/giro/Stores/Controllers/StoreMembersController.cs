using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace giro.Stores.Controllers;

[ApiController]
[Authorize]
[Route("api/stores/{storeId:int}/members")]
public class StoreMembersController(IStoreMemberService members, IAuthorizationService authorization)
    : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.MembersView)]
    public async Task<ActionResult<List<StoreMemberDto>>> List(int storeId) =>
        await members.ListAsync(storeId);

    [HttpPut("{userId:int}")]
    [Authorize(Policy = Permissions.MembersManage)]
    public async Task<ActionResult<StoreMemberDto>> ChangeRole(int storeId, int userId, UpdateMemberRoleDto dto)
    {
        var result = await members.ChangeRoleAsync(storeId, userId, dto, User.GetUserId(), await IsAdminAsync());
        return result.Succeeded ? Ok(result.Member) : Fail(result);
    }

    [HttpDelete("{userId:int}")]
    [Authorize(Policy = Permissions.MembersManage)]
    public async Task<IActionResult> Remove(int storeId, int userId)
    {
        var result = await members.RemoveAsync(storeId, userId, await IsAdminAsync());
        return result.Succeeded ? NoContent() : Fail(result);
    }

    private async Task<bool> IsAdminAsync() =>
        (await authorization.AuthorizeAsync(User, Policies.StoreAdmin)).Succeeded;

    private ActionResult Fail(MemberResult result) => result.Error switch
    {
        MemberError.InvalidRole => BadRequest(new { message = result.Detail }),
        MemberError.MemberNotFound => NotFound(new { message = "That user is not a member of this store." }),
        MemberError.LastAdmin => Conflict(new { message = result.Detail }),
        MemberError.Forbidden => StatusCode(StatusCodes.Status403Forbidden, new { message = result.Detail }),
        _ => StatusCode(StatusCodes.Status500InternalServerError),
    };
}
