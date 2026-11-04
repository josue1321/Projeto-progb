using giro.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace giro.Stores.Authorization;

public class StoreAccessHandler(AppDbContext db, IHttpContextAccessor http)
    : AuthorizationHandler<StoreAccessRequirement>
{
    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context, StoreAccessRequirement requirement)
    {
        var userId = context.User.TryGetUserId();
        var storeIdValue = http.HttpContext?.Request.RouteValues["storeId"]?.ToString();

        if (userId is null || !int.TryParse(storeIdValue, out var storeId))
            return;

        var role = await db.StoreMembers.AsNoTracking()
            .Where(m => m.UserId == userId && m.StoreId == storeId)
            .Select(m => m.Role)
            .SingleOrDefaultAsync();

        if (role is null)
            return;

        if (role.IsSystem)
        {
            context.Succeed(requirement);
            return;
        }

        if (requirement.AdminOnly)
            return;

        if (requirement.AnyOf.Length == 0)
        {
            context.Succeed(requirement);
            return;
        }

        var held = Permissions.Expand(role.Permissions);
        if (requirement.AnyOf.Any(held.Contains))
            context.Succeed(requirement);
    }
}
