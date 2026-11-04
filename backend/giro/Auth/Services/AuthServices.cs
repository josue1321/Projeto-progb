using giro.Auth.Dto;
using giro.Auth.Models;
using giro.Auth.Services.Interfaces;
using giro.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace giro.Auth.Services;

public class AuthService(AppDbContext db, ITokenService tokens) : IAuthService
{
    private readonly PasswordHasher<User> _hasher = new();

    public async Task<AuthResponseDto?> RegisterAsync(RegisterDto dto)
    {
        var email = Normalize(dto.Email);

        if (await db.Users.AnyAsync(u => u.Email == email))
            return null;

        var user = new User { Name = dto.Name.Trim(), Email = email, PasswordHash = "" };
        user.PasswordHash = _hasher.HashPassword(user, dto.Password);

        db.Users.Add(user);
        await db.SaveChangesAsync();

        return tokens.Create(user);
    }

    public async Task<AuthResponseDto?> LoginAsync(LoginDto dto)
    {
        var email = Normalize(dto.Email);
        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == email);

        if (user is null)
            return null;

        var result = _hasher.VerifyHashedPassword(user, user.PasswordHash, dto.Password);
        if (result == PasswordVerificationResult.Failed)
            return null;

        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = _hasher.HashPassword(user, dto.Password);
            await db.SaveChangesAsync();
        }

        return tokens.Create(user);
    }

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();
}
