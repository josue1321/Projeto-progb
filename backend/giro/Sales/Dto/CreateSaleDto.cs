using System.ComponentModel.DataAnnotations;
using giro.Sales.Models;

namespace giro.Sales.Dto;

public record CreateSaleDto
{
    public required PaymentMethod PaymentMethod { get; set; }

    [Required, MinLength(1), MaxLength(200)]
    public required List<SaleItemInputDto> Items { get; set; }
}

public record SaleItemInputDto
{
    public required int ProductId { get; set; }

    [Range(1, 10_000)]
    public required int Quantity { get; set; }
}
