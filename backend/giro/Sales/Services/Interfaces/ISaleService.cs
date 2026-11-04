using giro.Common;
using giro.Sales.Dto;
using giro.Sales.Models;

namespace giro.Sales.Services;

public enum SaleError
{
    None,
    ProductNotFound,
    SaleNotFound,
    InvalidTransition,
    InsufficientStock,
    Forbidden,
}

public record SaleResult(SaleError Error, SaleDto? Sale = null, string? Detail = null)
{
    public bool Succeeded => Error == SaleError.None;
}

public interface ISaleService
{
    /// <summary>
    /// Lists the store's sales. Pass <paramref name="onlyUserId"/> to restrict the list to one
    /// user's sales (used for Cashiers); pass null to see every sale in the store.
    /// </summary>
    Task<PagedResult<SaleDto>> ListAsync(int storeId, int? onlyUserId, SaleFilterDto filter);

    Task<SaleDto?> GetAsync(int storeId, int saleId, int? onlyUserId);

    /// <summary>Creates a Pending sale. Prices are copied from the products; stock is not touched yet.</summary>
    Task<SaleResult> CreateAsync(int storeId, int userId, CreateSaleDto dto);

    /// <summary>
    /// Pending → Paid (decrements stock), Pending → Cancelled, Paid → Cancelled (restores stock).
    /// Cancelling a Paid sale requires <paramref name="canCancelPaid"/> (the sales.cancel_paid permission).
    /// </summary>
    Task<SaleResult> UpdateStatusAsync(
        int storeId, int saleId, int? onlyUserId, SaleStatus newStatus, bool canCancelPaid);
}
