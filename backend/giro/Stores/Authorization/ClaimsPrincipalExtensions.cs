using System.Security.Claims;

namespace giro.Stores.Authorization;

public static class ClaimsPrincipalExtensions
{
    public static int? TryGetUserId(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    public static int GetUserId(this ClaimsPrincipal user) =>
        user.TryGetUserId() ?? throw new InvalidOperationException("Authenticated user has no id claim.");
}
