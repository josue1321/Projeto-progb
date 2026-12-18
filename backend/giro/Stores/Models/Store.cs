using giro.Sales.Models;

namespace giro.Stores.Models;

public class Store
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public int LowStockThreshold { get; set; } = 5;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<StoreMember> Members { get; set; } = [];
    public List<Role> Roles { get; set; } = [];
    public List<Product> Products { get; set; } = [];
    public List<Sale> Sales { get; set; } = [];
}
