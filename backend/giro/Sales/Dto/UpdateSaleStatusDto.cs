using giro.Sales.Models;

namespace giro.Sales.Dto;

public record UpdateSaleStatusDto
{
    public required SaleStatus Status { get; set; }
}
