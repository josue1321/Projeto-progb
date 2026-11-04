using System.ComponentModel.DataAnnotations;

namespace giro.Auth.Dto;

public record RegisterDto
{
    [Required, StringLength(50)]
    public required string Name { get; set; }
    [Required, EmailAddress]
    public required string Email { get; set; }
    [Required, MinLength(8)]
    public required string Password { get; set; }
}
