using giro.Auth.Models;

namespace giro.Stores.Models;

public class StoreMember
{
    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int StoreId { get; set; }
    public Store Store { get; set; } = null!;

    public int RoleId { get; set; }
    public Role Role { get; set; } = null!;

    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
}
