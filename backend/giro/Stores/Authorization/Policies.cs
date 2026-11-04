namespace giro.Stores.Authorization;

public static class Policies
{
    /// <summary>Any member of the store, whatever their role.</summary>
    public const string StoreMember = "StoreMember";

    /// <summary>Holds the Admin role in the store.</summary>
    public const string StoreAdmin = "StoreAdmin";

    /// <summary>Can read products: products.view or sales.create (a cashier needs the catalogue).</summary>
    public const string ProductsRead = "ProductsRead";

    /// <summary>Can read sales: sales.create (own sales) or sales.view_all.</summary>
    public const string SalesRead = "SalesRead";
}
