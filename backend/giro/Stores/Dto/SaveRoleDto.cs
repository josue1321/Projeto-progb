using System.ComponentModel.DataAnnotations;

namespace giro.Stores.Dto;

public record SaveRoleDto
{
    [Required, StringLength(50, MinimumLength = 1)]
    public required string Name { get; set; }

    public List<string> Permissions { get; set; } = [];
}
