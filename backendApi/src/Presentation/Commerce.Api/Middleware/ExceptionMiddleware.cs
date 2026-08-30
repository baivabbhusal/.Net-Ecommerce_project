using System.Net;
using System.Text.Json;
using Commerce.Application.Common;
using Commerce.Application.Common.Exceptions;

namespace Commerce.Api.Middleware;

public class ExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionMiddleware> _logger;

    public ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/json";

        var statusCode = exception switch
        {
            ApiException apiEx => apiEx.StatusCode,
            UnauthorizedAccessException => (int)HttpStatusCode.Unauthorized,
            _ => (int)HttpStatusCode.InternalServerError
        };

        if (statusCode == (int)HttpStatusCode.InternalServerError)
            _logger.LogError(exception, "Unhandled exception occurred: {Message}", exception.Message);

        context.Response.StatusCode = statusCode;

        var errorMessage = !string.IsNullOrWhiteSpace(exception.Message)
            ? (exception.InnerException != null ? $"{exception.Message} -> {exception.InnerException.Message}" : exception.Message)
            : "An unexpected error occurred.";

        var response = ApiResponse<object>.FailureResponse(errorMessage);

        var json = JsonSerializer.Serialize(response, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        });

        await context.Response.WriteAsync(json);

    }
}
