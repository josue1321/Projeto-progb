using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace giro.Stores.Controllers;

[ApiController]
[Authorize]
[Route("api/stores")]
public class StoresController(IStoreService stores) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<MyStoreDto>> Create(CreateStoreDto dto)
    {
        var store = await stores.CreateAsync(User.GetUserId(), dto);
        return CreatedAtAction(nameof(Get), new { storeId = store.Id }, store);
    }

    [HttpGet]
    public async Task<ActionResult<List<MyStoreDto>>> ListMine() =>
        await stores.ListForUserAsync(User.GetUserId());

    [HttpGet("{storeId:int}")]
    [Authorize(Policy = Policies.StoreMember)]
    public async Task<ActionResult<StoreDto>> Get(int storeId)
    {
        var store = await stores.GetAsync(storeId);
        return store is null ? NotFound() : store;
    }

    [HttpPut("{storeId:int}/settings")]
    [Authorize(Policy = Policies.StoreAdmin)]
    public async Task<IActionResult> UpdateSettings(int storeId, UpdateStoreSettingsDto dto) =>
        await stores.UpdateSettingsAsync(storeId, dto) ? NoContent() : NotFound();

    [HttpDelete("{storeId:int}")]
    [Authorize(Policy = Policies.StoreAdmin)]
    public async Task<IActionResult> Delete(int storeId) =>
        await stores.DeleteAsync(storeId) ? NoContent() : NotFound();
}
