using giro.Data;
using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Models;
using giro.Stores.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace giro.Stores.Services;

public class RoleService(AppDbContext db) : IRoleService
{
    public async Task<List<RoleDto>> ListAsync(int storeId)
    {
        var rows = await db.Roles.AsNoTracking()
            .Where(r => r.StoreId == null || r.StoreId == storeId)
            .OrderBy(r => r.StoreId != null).ThenBy(r => r.Name) // Admin first
            .Select(r => new
            {
                Role = r,
                MemberCount = r.Memberships.Count(m => m.StoreId == storeId),
            })
            .ToListAsync();

        return rows.Select(r => ToDto(r.Role, r.MemberCount)).ToList();
    }

    public async Task<RoleResult> CreateAsync(int storeId, SaveRoleDto dto)
    {
        var permissions = Normalize(dto.Permissions, out var invalid);
        if (invalid.Count > 0)
            return new(RoleError.InvalidPermission, Detail: $"Unknown permissions: {string.Join(", ", invalid)}.");

        var name = dto.Name.Trim();
        if (await NameTakenAsync(storeId, name, exceptRoleId: 0))
            return new(RoleError.NameTaken, Detail: $"A role named \"{name}\" already exists.");

        var role = new Role { Name = name, StoreId = storeId, Permissions = permissions };
        db.Roles.Add(role);
        await db.SaveChangesAsync();

        return new(RoleError.None, ToDto(role, 0));
    }

    public async Task<RoleResult> UpdateAsync(int storeId, int roleId, SaveRoleDto dto)
    {
        var role = await FindAsync(storeId, roleId);
        if (role is null)
            return new(RoleError.NotFound);
        if (role.IsSystem)
            return new(RoleError.SystemRole, Detail: "The Admin role can't be modified.");

        var permissions = Normalize(dto.Permissions, out var invalid);
        if (invalid.Count > 0)
            return new(RoleError.InvalidPermission, Detail: $"Unknown permissions: {string.Join(", ", invalid)}.");

        var name = dto.Name.Trim();
        if (await NameTakenAsync(storeId, name, exceptRoleId: roleId))
            return new(RoleError.NameTaken, Detail: $"A role named \"{name}\" already exists.");

        role.Name = name;
        role.Permissions = permissions;
        await db.SaveChangesAsync();

        var count = await db.StoreMembers.CountAsync(m => m.RoleId == roleId);
        return new(RoleError.None, ToDto(role, count));
    }

    public async Task<RoleResult> DeleteAsync(int storeId, int roleId)
    {
        var role = await FindAsync(storeId, roleId);
        if (role is null)
            return new(RoleError.NotFound);
        if (role.IsSystem)
            return new(RoleError.SystemRole, Detail: "The Admin role can't be deleted.");

        if (await db.StoreMembers.AnyAsync(m => m.RoleId == roleId))
            return new(RoleError.InUse, Detail: "Reassign the members of this role before deleting it.");

        db.Roles.Remove(role);
        await db.SaveChangesAsync();
        return new(RoleError.None);
    }

    private Task<Role?> FindAsync(int storeId, int roleId) =>
        db.Roles.SingleOrDefaultAsync(r => r.Id == roleId && (r.StoreId == null || r.StoreId == storeId));

    private Task<bool> NameTakenAsync(int storeId, string name, int exceptRoleId)
    {
        var lower = name.ToLower();
        return db.Roles.AnyAsync(r =>
            (r.StoreId == null || r.StoreId == storeId) && r.Id != exceptRoleId && r.Name.ToLower() == lower);
    }

    private static List<string> Normalize(IEnumerable<string> input, out List<string> invalid)
    {
        var cleaned = input.Select(p => p.Trim()).Where(p => p.Length > 0).Distinct().ToList();
        invalid = cleaned.Where(p => !Permissions.IsValid(p)).ToList();
        return cleaned.Where(Permissions.IsValid).ToList();
    }

    private static RoleDto ToDto(Role role, int memberCount) =>
        new(role.Id, role.Name, role.IsSystem, Permissions.For(role), memberCount);
}
