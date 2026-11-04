using giro.Stores.Models;

namespace giro.Stores.Authorization;

public static class Permissions
{
    public const string ProductsView = "products.view";
    public const string ProductsManage = "products.manage";
    public const string SalesCreate = "sales.create";
    public const string SalesViewAll = "sales.view_all";
    public const string SalesCancelPaid = "sales.cancel_paid";
    public const string MembersView = "members.view";
    public const string MembersManage = "members.manage";

    public static readonly IReadOnlyDictionary<string, string> Descriptions = new Dictionary<string, string>
    {
        [ProductsView] = "View products and stock",
        [ProductsManage] = "Create, edit and delete products (includes viewing)",
        [SalesCreate] = "Register sales and mark your own sales as paid or cancelled",
        [SalesViewAll] = "See and update every sale in the store, not only your own",
        [SalesCancelPaid] = "Cancel a paid sale (stock is restored)",
        [MembersView] = "View the store's members, roles and pending invites",
        [MembersManage] = "Invite people, revoke invites, change members' roles and remove members (includes viewing)",
    };

    public static readonly IReadOnlyList<string> All = [.. Descriptions.Keys];

    public static bool IsValid(string permission) => Descriptions.ContainsKey(permission);

    /// <summary>Adds the permissions that are implied by others (manage includes view).</summary>
    public static HashSet<string> Expand(IEnumerable<string> held)
    {
        var set = new HashSet<string>(held);
        if (set.Contains(ProductsManage)) set.Add(ProductsView);
        if (set.Contains(MembersManage)) set.Add(MembersView);
        return set;
    }

    /// <summary>The effective permissions of a role (everything for the system Admin role).</summary>
    public static List<string> For(Role role) =>
        role.IsSystem ? [.. All] : [.. Expand(role.Permissions).OrderBy(p => p)];
}
