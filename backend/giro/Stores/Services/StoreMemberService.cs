using giro.Data;
using giro.Stores.Dto;
using giro.Stores.Models;
using giro.Stores.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace giro.Stores.Services;

public class StoreMemberService(AppDbContext db) : IStoreMemberService
{
    public Task<List<StoreMemberDto>> ListAsync(int storeId) =>
        db.StoreMembers.AsNoTracking()
            .Where(m => m.StoreId == storeId)
            .OrderBy(m => m.User.Name)
            .Select(m => new StoreMemberDto(m.UserId, m.User.Name, m.User.Email, m.RoleId, m.Role.Name, m.JoinedAt))
            .ToListAsync();

    public async Task<MemberResult> ChangeRoleAsync(
        int storeId, int userId, UpdateMemberRoleDto dto, int callerId, bool callerIsAdmin)
    {
        var role = await FindRoleAsync(storeId, dto.RoleId);
        if (role is null)
            return new(MemberError.InvalidRole, Detail: "That role doesn't exist in this store.");

        var member = await db.StoreMembers
            .Include(m => m.User)
            .Include(m => m.Role)
            .SingleOrDefaultAsync(m => m.StoreId == storeId && m.UserId == userId);
        if (member is null)
            return new(MemberError.MemberNotFound);

        if (userId == callerId && !callerIsAdmin)
            return new(MemberError.Forbidden, Detail: "You can't change your own role.");

        if ((member.Role.IsSystem || role.IsSystem) && !callerIsAdmin)
            return new(MemberError.Forbidden, Detail: "Only an Admin can grant or change the Admin role.");

        var demotingAdmin = member.Role.IsSystem && !role.IsSystem;
        if (demotingAdmin && await CountAdminsAsync(storeId) <= 1)
            return new(MemberError.LastAdmin, Detail: "A store must keep at least one Admin.");

        member.Role = role;
        await db.SaveChangesAsync();

        return new(MemberError.None,
            new StoreMemberDto(member.UserId, member.User.Name, member.User.Email, role.Id, role.Name, member.JoinedAt));
    }

    public async Task<MemberResult> RemoveAsync(int storeId, int userId, bool callerIsAdmin)
    {
        var member = await db.StoreMembers
            .Include(m => m.Role)
            .SingleOrDefaultAsync(m => m.StoreId == storeId && m.UserId == userId);
        if (member is null)
            return new(MemberError.MemberNotFound);

        if (member.Role.IsSystem)
        {
            if (!callerIsAdmin)
                return new(MemberError.Forbidden, Detail: "Only an Admin can remove an Admin.");

            if (await CountAdminsAsync(storeId) <= 1)
                return new(MemberError.LastAdmin, Detail: "A store must keep at least one Admin.");
        }

        db.StoreMembers.Remove(member);
        await db.SaveChangesAsync();
        return new(MemberError.None);
    }

    private Task<Role?> FindRoleAsync(int storeId, int roleId) =>
        db.Roles.SingleOrDefaultAsync(r => r.Id == roleId && (r.StoreId == null || r.StoreId == storeId));

    private Task<int> CountAdminsAsync(int storeId) =>
        db.StoreMembers.CountAsync(m => m.StoreId == storeId && m.Role.StoreId == null);
}
