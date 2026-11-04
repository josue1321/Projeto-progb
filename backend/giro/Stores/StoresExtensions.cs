using giro.Stores.Authorization;
using giro.Stores.Services;
using giro.Stores.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;

namespace giro.Stores;

public static class StoresExtensions
{
    public static IServiceCollection AddStoresFeature(this IServiceCollection services)
    {
        services.AddHttpContextAccessor();
        services.AddScoped<IStoreService, StoreService>();
        services.AddScoped<IStoreMemberService, StoreMemberService>();
        services.AddScoped<IRoleService, RoleService>();
        services.AddScoped<IInviteService, InviteService>();
        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<IAuthorizationHandler, StoreAccessHandler>();

        services.AddAuthorization(options =>
        {
            void Add(string name, StoreAccessRequirement requirement) =>
                options.AddPolicy(name, p => p.RequireAuthenticatedUser().AddRequirements(requirement));

            Add(Policies.StoreMember, new StoreAccessRequirement());
            Add(Policies.StoreAdmin, new StoreAccessRequirement(adminOnly: true));
            Add(Policies.ProductsRead, new StoreAccessRequirement(false, Permissions.ProductsView, Permissions.SalesCreate));
            Add(Policies.SalesRead, new StoreAccessRequirement(false, Permissions.SalesCreate, Permissions.SalesViewAll));

            // One policy per permission, named after the permission itself.
            foreach (var permission in Permissions.All)
                Add(permission, new StoreAccessRequirement(false, permission));
        });

        return services;
    }
}
