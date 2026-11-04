using giro.Sales.Models;

namespace giro.Stores.Models;

public class Product
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int StockQuantity { get; set; }

    public int StoreId { get; set; }
    public Store Store { get; set; } = null!;

    public List<SaleItem> SaleItems { get; set; } = [];
}
