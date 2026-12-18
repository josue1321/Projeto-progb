using giro.Common;
using giro.Sales.Dto;
using giro.Sales.Services.Interfaces;
using giro.Stores.Authorization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace giro.Sales.Controllers;

[ApiController]
[Authorize(Policy = Policies.SalesRead)]
[Route("api/stores/{storeId:int}/sales")]
public class SalesController(ISaleService sales, IAuthorizationService authorization) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<SaleDto>>> List(int storeId, [FromQuery] SaleFilterDto filter)
    {
        int? onlyUserId = await HasAsync(Permissions.SalesViewAll) ? null : User.GetUserId();
        return await sales.ListAsync(storeId, onlyUserId, filter);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SaleDto>> Get(int storeId, int id)
    {
        int? onlyUserId = await HasAsync(Permissions.SalesViewAll) ? null : User.GetUserId();
        var sale = await sales.GetAsync(storeId, id, onlyUserId);
        return sale is null ? NotFound() : sale;
    }

    [HttpPost]
    [Authorize(Policy = Permissions.SalesCreate)]
    public async Task<ActionResult<SaleDto>> Create(int storeId, CreateSaleDto dto)
    {
        var result = await sales.CreateAsync(storeId, User.GetUserId(), dto);
        if (!result.Succeeded)
            return Fail(result);

        return CreatedAtAction(nameof(Get), new { storeId, id = result.Sale!.Id }, result.Sale);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = Permissions.SalesCreate)]
    public async Task<ActionResult<SaleDto>> Update(int storeId, int id, CreateSaleDto dto)
    {
        int? onlyUserId = await HasAsync(Permissions.SalesViewAll) ? null : User.GetUserId();
        var result = await sales.UpdateAsync(storeId, id, onlyUserId, dto);
        return result.Succeeded ? Ok(result.Sale) : Fail(result);
    }

    [HttpPatch("{id:int}/status")]
    [Authorize(Policy = Permissions.SalesCreate)]
    public async Task<ActionResult<SaleDto>> UpdateStatus(int storeId, int id, UpdateSaleStatusDto dto)
    {
        int? onlyUserId = await HasAsync(Permissions.SalesViewAll) ? null : User.GetUserId();
        var canCancelPaid = await HasAsync(Permissions.SalesCancelPaid);

        var result = await sales.UpdateStatusAsync(storeId, id, onlyUserId, dto.Status, canCancelPaid);
        return result.Succeeded ? Ok(result.Sale) : Fail(result);
    }

    private async Task<bool> HasAsync(string policy) =>
        (await authorization.AuthorizeAsync(User, policy)).Succeeded;

    private ActionResult Fail(SaleResult result) => result.Error switch
    {
        SaleError.ProductNotFound => BadRequest(new { message = result.Detail }),
        SaleError.InvalidAdjustment => BadRequest(new { message = result.Detail }),
        SaleError.SaleNotFound => NotFound(),
        SaleError.InvalidTransition => Conflict(new { message = result.Detail }),
        SaleError.InsufficientStock => Conflict(new { message = result.Detail }),
        SaleError.Forbidden => StatusCode(StatusCodes.Status403Forbidden, new { message = result.Detail }),
        _ => StatusCode(StatusCodes.Status500InternalServerError),
    };
}
