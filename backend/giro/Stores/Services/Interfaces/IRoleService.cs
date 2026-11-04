using giro.Stores.Dto;

namespace giro.Stores.Services.Interfaces;

public enum RoleError
{
    None,
    NotFound,
    NameTaken,
    InvalidPermission,
    SystemRole,
    InUse,
}

public record RoleResult(RoleError Error, RoleDto? Role = null, string? Detail = null)
{
    public bool Succeeded => Error == RoleError.None;
}

public interface IRoleService
{
    Task<List<RoleDto>> ListAsync(int storeId);

    Task<RoleResult> CreateAsync(int storeId, SaveRoleDto dto);
    Task<RoleResult> UpdateAsync(int storeId, int roleId, SaveRoleDto dto);

    Task<RoleResult> DeleteAsync(int storeId, int roleId);
}
