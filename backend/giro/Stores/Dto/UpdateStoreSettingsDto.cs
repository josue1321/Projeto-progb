using System.ComponentModel.DataAnnotations;

namespace giro.Stores.Dto;

public record UpdateStoreSettingsDto
{
    [Range(0, 1_000_000)]
    public required int LowStockThreshold { get; set; }
}
