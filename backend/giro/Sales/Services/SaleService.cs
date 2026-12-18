using giro.Common;
using System.Linq.Expressions;
using giro.Data;
using giro.Sales.Dto;
using giro.Sales.Models;
using Microsoft.EntityFrameworkCore;
using giro.Sales.Services.Interfaces;

namespace giro.Sales.Services;

public class SaleService(AppDbContext db) : ISaleService
{
    private static readonly Expression<Func<Sale, SaleDto>> ToDto = s => new SaleDto(
        s.Id,
        s.TotalPrice,
        s.Adjustment,
        s.PaymentMethod,
        s.Status,
        s.CreatedAt,
        s.UpdatedAt,
        s.UserId,
        s.User.Name,
        s.SaleItems
            .OrderBy(i => i.Id)
            .Select(i => new SaleItemDto(i.ProductId, i.Product.Name, i.Quantity, i.ProductPrice, i.ProductPrice * i.Quantity))
            .ToList());

    public async Task<PagedResult<SaleDto>> ListAsync(int storeId, int? onlyUserId, SaleFilterDto filter)
    {
        var query = db.Sales.AsNoTracking().Where(s => s.StoreId == storeId);

        if (onlyUserId is int userId)
            query = query.Where(s => s.UserId == userId);

        if (filter.Status is SaleStatus status)
            query = query.Where(s => s.Status == status);

        if (filter.From is DateTime from)
        {
            var fromUtc = AsUtc(from);
            query = query.Where(s => s.CreatedAt >= fromUtc);
        }

        if (filter.To is DateTime to)
        {
            var toUtc = AsUtc(to);
            query = query.Where(s => s.CreatedAt <= toUtc);
        }

        var total = await query.CountAsync();
        var items = await query
            .OrderByDescending(s => s.CreatedAt).ThenByDescending(s => s.Id)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .Select(ToDto)
            .ToListAsync();

        return new PagedResult<SaleDto>(items, filter.Page, filter.PageSize, total);
    }

    public Task<SaleDto?> GetAsync(int storeId, int saleId, int? onlyUserId)
    {
        var query = db.Sales.AsNoTracking().Where(s => s.StoreId == storeId && s.Id == saleId);

        if (onlyUserId is int userId)
            query = query.Where(s => s.UserId == userId);

        return query.Select(ToDto).SingleOrDefaultAsync();
    }

    public async Task<SaleResult> CreateAsync(int storeId, int userId, CreateSaleDto dto)
    {
        var (items, error) = await BuildItemsAsync(storeId, dto, []);
        if (error is not null)
            return error;

        var sale = new Sale
        {
            StoreId = storeId,
            UserId = userId,
            PaymentMethod = dto.PaymentMethod,
            Status = SaleStatus.Pending,
            SaleItems = items,
        };

        if (ApplyTotals(sale, dto.Adjustment) is { } invalid)
            return invalid;

        db.Sales.Add(sale);
        await db.SaveChangesAsync();

        return new(SaleError.None, await GetAsync(storeId, sale.Id, onlyUserId: null));
    }

    public async Task<SaleResult> UpdateAsync(int storeId, int saleId, int? onlyUserId, CreateSaleDto dto)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        var query = db.Sales.Where(s =>
            s.Id == saleId && s.StoreId == storeId && (onlyUserId == null || s.UserId == onlyUserId));

        var now = DateTime.UtcNow;
        var locked = await query
            .Where(s => s.Status == SaleStatus.Pending)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.UpdatedAt, now));

        if (locked == 0)
            return await query.AnyAsync()
                ? new(SaleError.InvalidTransition, Detail: "Only pending sales can be edited.")
                : new(SaleError.SaleNotFound);

        var sale = await query.Include(s => s.SaleItems).SingleAsync();

        var oldPrices = sale.SaleItems.ToDictionary(i => i.ProductId, i => i.ProductPrice);
        var (items, error) = await BuildItemsAsync(storeId, dto, oldPrices);
        if (error is not null)
            return error;

        sale.PaymentMethod = dto.PaymentMethod;
        sale.SaleItems.Clear();
        sale.SaleItems.AddRange(items);

        if (ApplyTotals(sale, dto.Adjustment) is { } invalid)
            return invalid;

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return new(SaleError.None, await GetAsync(storeId, saleId, onlyUserId: null));
    }

    private async Task<(List<SaleItem> Items, SaleResult? Error)> BuildItemsAsync(
        int storeId, CreateSaleDto dto, Dictionary<int, decimal> keptPrices)
    {
        var lines = dto.Items
            .GroupBy(i => i.ProductId)
            .Select(g => new { ProductId = g.Key, Quantity = g.Sum(i => i.Quantity) })
            .ToList();

        var ids = lines.Select(l => l.ProductId).ToList();
        var products = await db.Products
            .Where(p => p.StoreId == storeId && ids.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        var missing = ids.Where(id => !products.ContainsKey(id)).ToList();
        if (missing.Count > 0)
            return ([], new(SaleError.ProductNotFound, Detail: $"Products not found in this store: {string.Join(", ", missing)}."));

        var items = lines.Select(l => new SaleItem
        {
            ProductId = l.ProductId,
            Quantity = l.Quantity,
            ProductPrice = keptPrices.TryGetValue(l.ProductId, out var price) ? price : products[l.ProductId].Price,
        }).ToList();

        return (items, null);
    }

    private static SaleResult? ApplyTotals(Sale sale, decimal adjustment)
    {
        sale.Adjustment = Math.Round(adjustment, 2);
        sale.TotalPrice = sale.SaleItems.Sum(i => i.ProductPrice * i.Quantity) + sale.Adjustment;

        return sale.TotalPrice < 0
            ? new(SaleError.InvalidAdjustment, Detail: "The discount can't be larger than the sale.")
            : null;
    }

    public async Task<SaleResult> UpdateStatusAsync(
        int storeId, int saleId, int? onlyUserId, SaleStatus newStatus, bool canCancelPaid)
    {
        var sale = await db.Sales.AsNoTracking()
            .Include(s => s.SaleItems)
            .SingleOrDefaultAsync(s =>
                s.Id == saleId && s.StoreId == storeId && (onlyUserId == null || s.UserId == onlyUserId));

        if (sale is null)
            return new(SaleError.SaleNotFound);

        var result = (sale.Status, newStatus) switch
        {
            (SaleStatus.Pending, SaleStatus.Paid) => await PayAsync(sale),
            (SaleStatus.Pending, SaleStatus.Cancelled) => await CancelPendingAsync(sale),
            (SaleStatus.Paid, SaleStatus.Cancelled) when !canCancelPaid =>
                new SaleResult(SaleError.Forbidden, Detail: "You don't have permission to cancel a paid sale."),
            (SaleStatus.Paid, SaleStatus.Cancelled) => await CancelPaidAsync(sale),
            _ => new SaleResult(SaleError.InvalidTransition,
                Detail: $"A {sale.Status} sale can't be changed to {newStatus}."),
        };

        if (!result.Succeeded)
            return result;

        return new(SaleError.None, await GetAsync(storeId, saleId, onlyUserId: null));
    }


    private async Task<SaleResult> PayAsync(Sale sale)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        var now = DateTime.UtcNow;

        var changed = await db.Sales
            .Where(s => s.Id == sale.Id && s.Status == SaleStatus.Pending)
            .ExecuteUpdateAsync(s => s
                .SetProperty(x => x.Status, SaleStatus.Paid)
                .SetProperty(x => x.UpdatedAt, now));

        if (changed == 0)
            return new(SaleError.InvalidTransition, Detail: "The sale is no longer pending.");

        var items = await db.SaleItems.AsNoTracking().Where(i => i.SaleId == sale.Id).ToListAsync();

        foreach (var item in items)
        {
            var productId = item.ProductId;
            var quantity = item.Quantity;

            var updated = await db.Products
                .Where(p => p.Id == productId && p.StockQuantity >= quantity)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.StockQuantity, p => p.StockQuantity - quantity));

            if (updated == 0)
            {
                await tx.RollbackAsync();
                var name = await db.Products.Where(p => p.Id == productId).Select(p => p.Name).SingleOrDefaultAsync();
                return new(SaleError.InsufficientStock, Detail: $"Not enough stock for \"{name ?? productId.ToString()}\".");
            }
        }

        await tx.CommitAsync();
        return new(SaleError.None);
    }

    private async Task<SaleResult> CancelPendingAsync(Sale sale)
    {
        var now = DateTime.UtcNow;

        var changed = await db.Sales
            .Where(s => s.Id == sale.Id && s.Status == SaleStatus.Pending)
            .ExecuteUpdateAsync(s => s
                .SetProperty(x => x.Status, SaleStatus.Cancelled)
                .SetProperty(x => x.UpdatedAt, now));

        return changed == 0
            ? new(SaleError.InvalidTransition, Detail: "The sale is no longer pending.")
            : new(SaleError.None);
    }

    private async Task<SaleResult> CancelPaidAsync(Sale sale)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        var now = DateTime.UtcNow;

        var changed = await db.Sales
            .Where(s => s.Id == sale.Id && s.Status == SaleStatus.Paid)
            .ExecuteUpdateAsync(s => s
                .SetProperty(x => x.Status, SaleStatus.Cancelled)
                .SetProperty(x => x.UpdatedAt, now));

        if (changed == 0)
            return new(SaleError.InvalidTransition, Detail: "The sale is no longer paid.");

        foreach (var item in sale.SaleItems)
        {
            var productId = item.ProductId;
            var quantity = item.Quantity;

            await db.Products
                .Where(p => p.Id == productId)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.StockQuantity, p => p.StockQuantity + quantity));
        }

        await tx.CommitAsync();
        return new(SaleError.None);
    }

    private static DateTime AsUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
    };
}
