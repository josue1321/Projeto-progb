using System.ComponentModel.DataAnnotations;

namespace giro.Stores.Dto;

public record SaveProductDto
{
    [Required, StringLength(200, MinimumLength = 1)]
    public required string Name { get; set; }

    [StringLength(2000)]
    public string Description { get; set; } = string.Empty;

    [Range(0.0, 1_000_000_000.0)]
    public decimal Price { get; set; }

    [Range(0, int.MaxValue)]
    public int StockQuantity { get; set; }
}
