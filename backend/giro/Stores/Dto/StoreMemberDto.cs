namespace giro.Stores.Dto;

public record StoreMemberDto(int UserId, string Name, string Email, int RoleId, string Role, DateTime JoinedAt);
