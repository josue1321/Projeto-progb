using giro.Auth.Models;

namespace giro.Stores.Models;

public enum InviteStatus { Pending, Accepted, Declined, Revoked, Expired }

public class StoreInvite
{
    public int Id { get; set; }

    public int StoreId { get; set; }
    public Store Store { get; set; } = null!;

    public required string Email { get; set; }

    public int RoleId { get; set; }
    public Role Role { get; set; } = null!;

    public int InvitedById { get; set; }
    public User InvitedBy { get; set; } = null!;

    public InviteStatus Status { get; set; } = InviteStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }
    public DateTime? RespondedAt { get; set; }
}
