using System.Linq.Expressions;
using giro.Data;
using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Models;
using giro.Stores.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace giro.Stores.Services;

public class InviteService(AppDbContext db) : IInviteService
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromDays(7);

    private static readonly Expression<Func<StoreInvite, InviteDto>> ToInviteDto = i => new InviteDto(
        i.Id, i.Email, i.RoleId, i.Role.Name, i.InvitedBy.Name, i.CreatedAt, i.ExpiresAt, i.Status);

    // ---------------- store side ----------------

    public async Task<InviteResult> CreateAsync(int storeId, int callerId, CreateInviteDto dto, bool callerIsAdmin)
    {
        var role = await db.Roles.SingleOrDefaultAsync(r =>
            r.Id == dto.RoleId && (r.StoreId == null || r.StoreId == storeId));
        if (role is null)
            return new(InviteError.InvalidRole, Detail: "That role doesn't exist in this store.");

        if (role.IsSystem && !callerIsAdmin)
            return new(InviteError.Forbidden, Detail: "Only an Admin can invite someone as Admin.");

        var email = dto.Email.Trim().ToLowerInvariant();

        if (await db.StoreMembers.AnyAsync(m => m.StoreId == storeId && m.User.Email == email))
            return new(InviteError.AlreadyMember, Detail: "That person is already a member of this store.");

        var now = DateTime.UtcNow;
        var existing = await db.StoreInvites.SingleOrDefaultAsync(i =>
            i.StoreId == storeId && i.Email == email && i.Status == InviteStatus.Pending);

        if (existing is not null)
        {
            if (existing.ExpiresAt > now)
                return new(InviteError.AlreadyInvited,
                    Detail: "There is already a pending invite for that email. Revoke it first to send a new one.");

            existing.Status = InviteStatus.Expired;
            await db.SaveChangesAsync(); // free the "one pending invite per email" slot before inserting
        }

        var invite = new StoreInvite
        {
            StoreId = storeId,
            Email = email,
            RoleId = role.Id,
            InvitedById = callerId,
            ExpiresAt = now + Lifetime,
        };
        db.StoreInvites.Add(invite);
        await db.SaveChangesAsync();

        var created = await db.StoreInvites.AsNoTracking()
            .Where(i => i.Id == invite.Id).Select(ToInviteDto).SingleAsync();
        return new(InviteError.None, created);
    }

    public Task<List<InviteDto>> ListForStoreAsync(int storeId)
    {
        var now = DateTime.UtcNow;
        return db.StoreInvites.AsNoTracking()
            .Where(i => i.StoreId == storeId && i.Status == InviteStatus.Pending && i.ExpiresAt > now)
            .OrderByDescending(i => i.CreatedAt)
            .Select(ToInviteDto)
            .ToListAsync();
    }

    public async Task<InviteResult> RevokeAsync(int storeId, int inviteId)
    {
        var now = DateTime.UtcNow;
        var changed = await db.StoreInvites
            .Where(i => i.Id == inviteId && i.StoreId == storeId && i.Status == InviteStatus.Pending)
            .ExecuteUpdateAsync(s => s
                .SetProperty(i => i.Status, InviteStatus.Revoked)
                .SetProperty(i => i.RespondedAt, now));

        return changed == 0
            ? new(InviteError.NotFound, Detail: "No pending invite with that id in this store.")
            : new(InviteError.None);
    }

    // ---------------- invitee side ----------------

    public async Task<List<MyInviteDto>> ListMineAsync(int userId)
    {
        var email = await EmailOfAsync(userId);
        var now = DateTime.UtcNow;

        return await db.StoreInvites.AsNoTracking()
            .Where(i => i.Email == email && i.Status == InviteStatus.Pending && i.ExpiresAt > now)
            .OrderByDescending(i => i.CreatedAt)
            .Select(i => new MyInviteDto(
                i.Id, i.StoreId, i.Store.Name, i.Role.Name, i.InvitedBy.Name, i.CreatedAt, i.ExpiresAt))
            .ToListAsync();
    }

    public async Task<InviteResult> AcceptAsync(int userId, int inviteId)
    {
        var email = await EmailOfAsync(userId);

        var invite = await db.StoreInvites.AsNoTracking()
            .Include(i => i.Role)
            .Include(i => i.Store)
            .SingleOrDefaultAsync(i => i.Id == inviteId && i.Email == email);

        if (invite is null)
            return new(InviteError.NotFound);

        var now = DateTime.UtcNow;
        if (invite.Status != InviteStatus.Pending || invite.ExpiresAt <= now)
            return new(InviteError.NotPending, Detail: "This invite has expired or was already answered.");

        if (await db.StoreMembers.AnyAsync(m => m.StoreId == invite.StoreId && m.UserId == userId))
            return new(InviteError.AlreadyMember, Detail: "You are already a member of this store.");

        await using var tx = await db.Database.BeginTransactionAsync();

        // Conditional update so two concurrent accepts can't both succeed.
        var changed = await db.StoreInvites
            .Where(i => i.Id == inviteId && i.Status == InviteStatus.Pending && i.ExpiresAt > now)
            .ExecuteUpdateAsync(s => s
                .SetProperty(i => i.Status, InviteStatus.Accepted)
                .SetProperty(i => i.RespondedAt, now));

        if (changed == 0)
            return new(InviteError.NotPending, Detail: "This invite has expired or was already answered.");

        db.StoreMembers.Add(new StoreMember
        {
            UserId = userId,
            StoreId = invite.StoreId,
            RoleId = invite.RoleId,
        });
        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return new(InviteError.None,
            Store: new MyStoreDto(invite.StoreId, invite.Store.Name, invite.Role.Name, Permissions.For(invite.Role)));
    }

    public async Task<InviteResult> DeclineAsync(int userId, int inviteId)
    {
        var email = await EmailOfAsync(userId);

        var invite = await db.StoreInvites.AsNoTracking()
            .SingleOrDefaultAsync(i => i.Id == inviteId && i.Email == email);
        if (invite is null)
            return new(InviteError.NotFound);

        var now = DateTime.UtcNow;
        var changed = await db.StoreInvites
            .Where(i => i.Id == inviteId && i.Status == InviteStatus.Pending)
            .ExecuteUpdateAsync(s => s
                .SetProperty(i => i.Status, InviteStatus.Declined)
                .SetProperty(i => i.RespondedAt, now));

        return changed == 0
            ? new(InviteError.NotPending, Detail: "This invite was already answered.")
            : new(InviteError.None);
    }

    private Task<string> EmailOfAsync(int userId) =>
        db.Users.Where(u => u.Id == userId).Select(u => u.Email).SingleAsync();
}
