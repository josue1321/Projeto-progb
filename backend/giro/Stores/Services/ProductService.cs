using giro.Common;
using giro.Data;
using giro.Stores.Dto;
using giro.Stores.Models;
using giro.Stores.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace giro.Stores.Services;

public class ProductService(AppDbContext db) : IProductService
{
    public async Task<PagedResult<ProductDto>> ListAsync(int storeId, string? search, int page, int pageSize)
    {
        var query = db.Products.AsNoTracking().Where(p => p.StoreId == storeId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{EscapeLike(search.Trim())}%";
            query = query.Where(p => EF.Functions.ILike(p.Name, pattern, "\\"));
        }

        var total = await query.CountAsync();
        var items = await query
            .OrderBy(p => p.Name).ThenBy(p => p.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProductDto(p.Id, p.Name, p.Description, p.Price, p.StockQuantity))
            .ToListAsync();

        return new PagedResult<ProductDto>(items, page, pageSize, total);
    }

    public Task<ProductDto?> GetAsync(int storeId, int productId) =>
        db.Products.AsNoTracking()
            .Where(p => p.StoreId == storeId && p.Id == productId)
            .Select(p => new ProductDto(p.Id, p.Name, p.Description, p.Price, p.StockQuantity))
            .SingleOrDefaultAsync();

    public async Task<ProductDto> CreateAsync(int storeId, SaveProductDto dto)
    {
        var product = new Product
        {
            StoreId = storeId,
            Name = dto.Name.Trim(),
            Description = dto.Description.Trim(),
            Price = dto.Price,
            StockQuantity = dto.StockQuantity,
        };

        db.Products.Add(product);
        await db.SaveChangesAsync();
        return ToDto(product);
    }

    public async Task<ProductDto?> UpdateAsync(int storeId, int productId, SaveProductDto dto)
    {
        var product = await db.Products.SingleOrDefaultAsync(p => p.StoreId == storeId && p.Id == productId);
        if (product is null)
            return null;

        product.Name = dto.Name.Trim();
        product.Description = dto.Description.Trim();
        product.Price = dto.Price;
        product.StockQuantity = dto.StockQuantity;

        await db.SaveChangesAsync();
        return ToDto(product);
    }

    public async Task<DeleteProductResult> DeleteAsync(int storeId, int productId)
    {
        var product = await db.Products.SingleOrDefaultAsync(p => p.StoreId == storeId && p.Id == productId);
        if (product is null)
            return DeleteProductResult.NotFound;

        if (await db.SaleItems.AnyAsync(i => i.ProductId == productId))
            return DeleteProductResult.InUse;

        db.Products.Remove(product);
        await db.SaveChangesAsync();
        return DeleteProductResult.Deleted;
    }

    private static ProductDto ToDto(Product p) => new(p.Id, p.Name, p.Description, p.Price, p.StockQuantity);

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
}
