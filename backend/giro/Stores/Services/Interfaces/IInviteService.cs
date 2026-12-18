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
    Task<InviteResult> CreateAsync(int storeId, int callerId, CreateInviteDto dto, bool callerIsAdmin);

    Task<List<InviteDto>> ListForStoreAsync(int storeId);

    Task<InviteResult> RevokeAsync(int storeId, int inviteId);


    Task<List<MyInviteDto>> ListMineAsync(int userId);

    Task<InviteResult> AcceptAsync(int userId, int inviteId);

    Task<InviteResult> DeclineAsync(int userId, int inviteId);
}
