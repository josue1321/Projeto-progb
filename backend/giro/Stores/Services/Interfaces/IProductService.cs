using giro.Common;
using giro.Stores.Dto;

namespace giro.Stores.Services.Interfaces;

public enum DeleteProductResult { Deleted, NotFound, InUse }

public interface IProductService
{
    Task<PagedResult<ProductDto>> ListAsync(int storeId, string? search, int page, int pageSize);
    Task<ProductDto?> GetAsync(int storeId, int productId);
    Task<ProductDto> CreateAsync(int storeId, SaveProductDto dto);
    Task<ProductDto?> UpdateAsync(int storeId, int productId, SaveProductDto dto);

    Task<DeleteProductResult> DeleteAsync(int storeId, int productId);
}
