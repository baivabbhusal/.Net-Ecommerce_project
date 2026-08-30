using Commerce.Application.Common;
using Commerce.Application.Common.Exceptions;
using Commerce.Application.Interfaces;
using Commerce.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Commerce.Api.Controllers;

public class MockPaymentRequestDto
{
    public int OrderId { get; set; }
    public string CardNumber { get; set; } = string.Empty;
}

[Authorize]
[Route("api/[controller]")]
public class PaymentsController : BaseApiController
{
    private readonly IOrderService _orderService;

    public PaymentsController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    /// <summary>
    /// Mock payment processor. Simulates a successful charge and marks the order Processing/Paid.
    /// Any card number ending in an even digit succeeds; odd digit simulates a decline, for demo purposes.
    /// </summary>
    [HttpPost("process")]
    public async Task<ActionResult<ApiResponse<object>>> ProcessPayment(MockPaymentRequestDto dto)
    {
        var order = await _orderService.GetByIdAsync(CurrentUserId, dto.OrderId, false);

        if (string.IsNullOrWhiteSpace(dto.CardNumber) || dto.CardNumber.Length < 4)
            throw new BadRequestException("Invalid card number.");

        var lastDigit = dto.CardNumber[^1];
        var approved = (lastDigit - '0') % 2 == 0;

        if (!approved)
            return Ok(ApiResponse<object>.FailureResponse("Payment declined by mock processor."));

        var updated = await _orderService.UpdateStatusAsync(dto.OrderId, OrderStatus.Processing);
        return Ok(ApiResponse<object>.SuccessResponse(updated, "Payment approved. Order is now processing."));
    }
}
