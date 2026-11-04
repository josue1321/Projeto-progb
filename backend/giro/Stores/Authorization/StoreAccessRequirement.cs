using Microsoft.AspNetCore.Authorization;

namespace giro.Stores.Authorization;

public class StoreAccessRequirement(bool adminOnly = false, params string[] anyOf) : IAuthorizationRequirement
{
    public bool AdminOnly { get; } = adminOnly;
    public string[] AnyOf { get; } = anyOf;
}
