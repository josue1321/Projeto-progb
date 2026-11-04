using giro.Stores.Dto;

namespace giro.Stores.Services.Interfaces;

public enum MemberError
{
    None,
    InvalidRole,
    MemberNotFound,
    LastAdmin,
    Forbidden,
}

public record MemberResult(MemberError Error, StoreMemberDto? Member = null, string? Detail = null)
{
    public bool Succeeded => Error == MemberError.None;
}

public interface IStoreMemberService
{
    Task<List<StoreMemberDto>> ListAsync(int storeId);

    Task<MemberResult> ChangeRoleAsync(int storeId, int userId, UpdateMemberRoleDto dto, int callerId, bool callerIsAdmin);

    Task<MemberResult> RemoveAsync(int storeId, int userId, bool callerIsAdmin);
}
