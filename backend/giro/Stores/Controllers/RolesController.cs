using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace giro.Stores.Controllers;

[ApiController]
[Authorize]
[Route("api/stores/{storeId:int}/roles")]
public class RolesController(IRoleService roles) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.MembersView)]
    public async Task<ActionResult<List<RoleDto>>> List(int storeId) =>
        await roles.ListAsync(storeId);

    [HttpGet("permissions")]
    [Authorize(Policy = Policies.StoreMember)]
    public ActionResult<List<PermissionDto>> ListPermissions() =>
        Permissions.Descriptions.Select(p => new PermissionDto(p.Key, p.Value)).ToList();

    [HttpPost]
    [Authorize(Policy = Policies.StoreAdmin)]
    public async Task<ActionResult<RoleDto>> Create(int storeId, SaveRoleDto dto)
    {
        var result = await roles.CreateAsync(storeId, dto);
        return result.Succeeded
            ? Created($"api/stores/{storeId}/roles/{result.Role!.Id}", result.Role)
            : Fail(result);
    }

    [HttpPut("{roleId:int}")]
    [Authorize(Policy = Policies.StoreAdmin)]
    public async Task<ActionResult<RoleDto>> Update(int storeId, int roleId, SaveRoleDto dto)
    {
        var result = await roles.UpdateAsync(storeId, roleId, dto);
        return result.Succeeded ? Ok(result.Role) : Fail(result);
    }

    [HttpDelete("{roleId:int}")]
    [Authorize(Policy = Policies.StoreAdmin)]
    public async Task<IActionResult> Delete(int storeId, int roleId)
    {
        var result = await roles.DeleteAsync(storeId, roleId);
        return result.Succeeded ? NoContent() : Fail(result);
    }

    private ActionResult Fail(RoleResult result) => result.Error switch
    {
        RoleError.NotFound => NotFound(),
        RoleError.NameTaken => Conflict(new { message = result.Detail }),
        RoleError.InUse => Conflict(new { message = result.Detail }),
        RoleError.InvalidPermission => BadRequest(new { message = result.Detail }),
        RoleError.SystemRole => StatusCode(StatusCodes.Status403Forbidden, new { message = result.Detail }),
        _ => StatusCode(StatusCodes.Status500InternalServerError),
    };
}
