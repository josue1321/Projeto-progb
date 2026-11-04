using System.ComponentModel.DataAnnotations;
using giro.Common;
using giro.Stores.Authorization;
using giro.Stores.Dto;
using giro.Stores.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace giro.Stores.Controllers;

[ApiController]
[Authorize]
[Route("api/stores/{storeId:int}/products")]
public class ProductsController(IProductService products) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Policies.ProductsRead)]
    public async Task<ActionResult<PagedResult<ProductDto>>> List(
        int storeId,
        [FromQuery] string? search,
        [FromQuery, Range(1, int.MaxValue)] int page = 1,
        [FromQuery, Range(1, 100)] int pageSize = 20) =>
        await products.ListAsync(storeId, search, page, pageSize);

    [HttpGet("{id:int}")]
    [Authorize(Policy = Policies.ProductsRead)]
    public async Task<ActionResult<ProductDto>> Get(int storeId, int id)
    {
        var product = await products.GetAsync(storeId, id);
        return product is null ? NotFound() : product;
    }

    [HttpPost]
    [Authorize(Policy = Permissions.ProductsManage)]
    public async Task<ActionResult<ProductDto>> Create(int storeId, SaveProductDto dto)
    {
        var product = await products.CreateAsync(storeId, dto);
        return CreatedAtAction(nameof(Get), new { storeId, id = product.Id }, product);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = Permissions.ProductsManage)]
    public async Task<ActionResult<ProductDto>> Update(int storeId, int id, SaveProductDto dto)
    {
        var product = await products.UpdateAsync(storeId, id, dto);
        return product is null ? NotFound() : product;
    }

    [HttpDelete("{id:int}")]
    [Authorize(Policy = Permissions.ProductsManage)]
    public async Task<IActionResult> Delete(int storeId, int id) =>
        await products.DeleteAsync(storeId, id) switch
        {
            DeleteProductResult.Deleted => (IActionResult)NoContent(),
            DeleteProductResult.InUse => Conflict(new
            {
                message = "This product appears in existing sales and can't be deleted. Set its stock to 0 instead."
            }),
            _ => NotFound(),
        };
}
