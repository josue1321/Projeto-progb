using System.Text.RegularExpressions;
using giro.Sales.Dto;
using giro.Sales.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace giro.Sales.Controllers;

[ApiController]
[Authorize]
[Route("api/payment-methods")]
public partial class PaymentMethodsController : ControllerBase
{
    [HttpGet]
    public ActionResult<List<PaymentMethodDto>> List() =>
        Enum.GetNames<PaymentMethod>()
            .Select(name => new PaymentMethodDto(name, PascalCaseBoundary().Replace(name, " $1")))
            .ToList();

    [GeneratedRegex("(?<!^)([A-Z])")]
    private static partial Regex PascalCaseBoundary();
}
