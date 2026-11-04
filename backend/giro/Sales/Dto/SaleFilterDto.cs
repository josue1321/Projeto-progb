using System.ComponentModel.DataAnnotations;
using giro.Sales.Models;

namespace giro.Sales.Dto;

public record SaleFilterDto
{
    public SaleStatus? Status { get; init; }
    public DateTime? From { get; init; }
    public DateTime? To { get; init; }

    [Range(1, int.MaxValue)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
