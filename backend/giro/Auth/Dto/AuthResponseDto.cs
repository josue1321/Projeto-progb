namespace giro.Auth.Dto;

public record AuthResponseDto(string Token, DateTime ExpiresAt, string Email, string Name);
