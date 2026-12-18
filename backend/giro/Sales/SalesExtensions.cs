using System.Text.Json.Serialization;
using giro.Sales.Services;
using giro.Sales.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace giro.Sales;

public static class SalesExtensions
{
    public static IServiceCollection AddSalesFeature(this IServiceCollection services)
    {
        services.AddScoped<ISaleService, SaleService>();

        services.Configure<JsonOptions>(o =>
            o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));

        return services;
    }
}
