using giro.Auth.Models;
using giro.Stores.Models;

namespace giro.Sales.Models;

public enum PaymentMethod { Pix, CreditCard, Cash, DebitCard }
public enum SaleStatus { Pending, Paid, Cancelled }

public class Sale
{
    public int Id { get; set; }
    public decimal TotalPrice { get; set; }
    public decimal Adjustment { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public SaleStatus Status { get; set; } = SaleStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int StoreId { get; set; }
    public Store Store { get; set; } = null!;
    
    public List<SaleItem> SaleItems { get; set; } = [];
}
