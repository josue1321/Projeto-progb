using giro.Auth.Dto;
using giro.Auth.Models;

namespace giro.Auth.Services.Interfaces;

public interface ITokenService
{
    AuthResponseDto Create(User user);
}
