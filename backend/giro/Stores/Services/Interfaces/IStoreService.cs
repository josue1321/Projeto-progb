using giro.Stores.Dto;

namespace giro.Stores.Services.Interfaces;

public interface IStoreService
{
    Task<MyStoreDto> CreateAsync(int userId, CreateStoreDto dto);

    Task<List<MyStoreDto>> ListForUserAsync(int userId);

    Task<StoreDto?> GetAsync(int storeId);

    Task<bool> UpdateSettingsAsync(int storeId, UpdateStoreSettingsDto dto);

    Task<bool> DeleteAsync(int storeId);
}
