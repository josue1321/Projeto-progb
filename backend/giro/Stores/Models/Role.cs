using System.ComponentModel.DataAnnotations.Schema;

namespace giro.Stores.Models;

public static class RoleNames
{
    public const string Admin = "Admin";
}

public class Role
{
    public int Id { get; set; }
    public required string Name { get; set; }

    public int? StoreId { get; set; }
    public Store? Store { get; set; }

    public List<string> Permissions { get; set; } = [];

    [NotMapped]
    public bool IsSystem => StoreId is null;

    public List<StoreMember> Memberships { get; set; } = [];
}
