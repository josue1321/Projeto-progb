using giro.Sales.Models;

namespace giro.Sales.Dto;

public record SaleItemDto(int ProductId, string ProductName, int Quantity, decimal UnitPrice, decimal Subtotal);

public record SaleDto(
    int Id,
    decimal TotalPrice,
    decimal Adjustment,
    PaymentMethod PaymentMethod,
    SaleStatus Status,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    int UserId,
    string UserName,
    List<SaleItemDto> Items);
