using giro.Sales.Models;
using giro.Stores.Models;

namespace giro.Auth.Models;

public class User
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Email { get; set; }
    public required string PasswordHash { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<StoreMember> Memberships { get; set; } = [];
    public List<Sale> Sales { get; set; } = [];
}
