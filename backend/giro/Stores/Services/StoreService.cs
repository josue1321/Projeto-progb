using giro.Data;
using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Models;
using giro.Stores.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace giro.Stores.Services;

public class StoreService(AppDbContext db) : IStoreService
{
    public async Task<MyStoreDto> CreateAsync(int userId, CreateStoreDto dto)
    {
        var adminRole = await db.Roles.SingleAsync(r => r.StoreId == null && r.Name == RoleNames.Admin);

        var store = new Store { Name = dto.Name.Trim() };
        store.Members.Add(new StoreMember { UserId = userId, Role = adminRole });

        db.Stores.Add(store);
        await db.SaveChangesAsync();

        return new MyStoreDto(store.Id, store.Name, adminRole.Name, Permissions.For(adminRole));
    }

    public async Task<List<MyStoreDto>> ListForUserAsync(int userId)
    {
        var rows = await db.StoreMembers.AsNoTracking()
            .Where(m => m.UserId == userId)
            .OrderBy(m => m.Store.Name)
            .Select(m => new { m.StoreId, StoreName = m.Store.Name, m.Role })
            .ToListAsync();

        return rows
            .Select(r => new MyStoreDto(r.StoreId, r.StoreName, r.Role.Name, Permissions.For(r.Role)))
            .ToList();
    }

    public Task<StoreDto?> GetAsync(int storeId) =>
        db.Stores
            .Where(s => s.Id == storeId)
            .Select(s => new StoreDto(s.Id, s.Name, s.CreatedAt, s.Members.Count))
            .SingleOrDefaultAsync();
}
