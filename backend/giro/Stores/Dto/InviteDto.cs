using giro.Stores.Models;

namespace giro.Stores.Dto;

public record InviteDto(
    int Id, string Email, int RoleId, string Role, string InvitedBy,
    DateTime CreatedAt, DateTime ExpiresAt, InviteStatus Status);

public record MyInviteDto(
    int Id, int StoreId, string StoreName, string Role, string InvitedBy,
    DateTime CreatedAt, DateTime ExpiresAt);
