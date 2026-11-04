using System.ComponentModel.DataAnnotations;

namespace giro.Stores.Dto;

public record CreateInviteDto
{
    [Required, EmailAddress, StringLength(255)]
    public required string Email { get; set; }

    public required int RoleId { get; set; }
}
