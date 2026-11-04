using giro.Stores.Dto;

namespace giro.Stores.Services.Interfaces;

public enum InviteError
{
    None,
    InvalidRole,
    Forbidden,
    AlreadyMember,
    AlreadyInvited,
    NotFound,
    NotPending,
}

public record InviteResult(InviteError Error, InviteDto? Invite = null, MyStoreDto? Store = null, string? Detail = null)
{
    public bool Succeeded => Error == InviteError.None;
}

public interface IInviteService
{
    // ---- store side ----

    /// <summary>Invites an email address to the store. Only an Admin can offer the Admin role.</summary>
    Task<InviteResult> CreateAsync(int storeId, int callerId, CreateInviteDto dto, bool callerIsAdmin);

    /// <summary>Pending, non-expired invites of the store.</summary>
    Task<List<InviteDto>> ListForStoreAsync(int storeId);

    Task<InviteResult> RevokeAsync(int storeId, int inviteId);

    // ---- invitee side ----

    /// <summary>Pending, non-expired invites addressed to the user's email.</summary>
    Task<List<MyInviteDto>> ListMineAsync(int userId);

    /// <summary>Accepting creates the membership with the invited role.</summary>
    Task<InviteResult> AcceptAsync(int userId, int inviteId);

    Task<InviteResult> DeclineAsync(int userId, int inviteId);
}
