using giro.Stores.Models;
namespace giro.Sales.Models;

public class SaleItem
{
    public int Id { get; set; }
    public int Quantity { get; set; }

    public decimal ProductPrice { get; set; }

    public int SaleId { get; set; }
    public Sale Sale { get; set; } = null!;

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
}
