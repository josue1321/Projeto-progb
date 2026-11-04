using System.ComponentModel.DataAnnotations;

namespace giro.Stores.Dto;

public record CreateStoreDto
{
    [Required, StringLength(200, MinimumLength = 1)]
    public required string Name { get; set; }
}
