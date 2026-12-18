using giro.Common;
using giro.Sales.Dto;
using giro.Sales.Models;

namespace giro.Sales.Services.Interfaces;

public enum SaleError
{
    None,
    ProductNotFound,
    SaleNotFound,
    InvalidTransition,
    InsufficientStock,
    Forbidden,
    InvalidAdjustment,
}

public record SaleResult(SaleError Error, SaleDto? Sale = null, string? Detail = null)
{
    public bool Succeeded => Error == SaleError.None;
}

public interface ISaleService
{
    Task<PagedResult<SaleDto>> ListAsync(int storeId, int? onlyUserId, SaleFilterDto filter);

    Task<SaleDto?> GetAsync(int storeId, int saleId, int? onlyUserId);

    Task<SaleResult> CreateAsync(int storeId, int userId, CreateSaleDto dto);

    Task<SaleResult> UpdateAsync(int storeId, int saleId, int? onlyUserId, CreateSaleDto dto);

    Task<SaleResult> UpdateStatusAsync(
        int storeId, int saleId, int? onlyUserId, SaleStatus newStatus, bool canCancelPaid);
}
