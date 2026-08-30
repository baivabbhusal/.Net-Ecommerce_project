using Commerce.Application.Common;
using Commerce.Application.DTOs.Orders;
using Commerce.Application.Interfaces;
using Commerce.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Commerce.Api.Controllers;

[Authorize]
[Route("api/[controller]")]
public class OrdersController : BaseApiController
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpPost("checkout")]
    public async Task<ActionResult<ApiResponse<OrderDto>>> Checkout(CheckoutDto dto)
    {
        var result = await _orderService.CheckoutAsync(CurrentUserId, dto);
        return Ok(ApiResponse<OrderDto>.SuccessResponse(result, "Order placed successfully."));
    }

    [HttpGet("my")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<OrderDto>>>> GetMyOrders()
    {
        var result = await _orderService.GetOrderHistoryAsync(CurrentUserId);
        return Ok(ApiResponse<IReadOnlyList<OrderDto>>.SuccessResponse(result));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ApiResponse<OrderDto>>> GetById(int id)
    {
        var isAdmin = User.IsInRole("Admin");
        var result = await _orderService.GetByIdAsync(CurrentUserId, id, isAdmin);
        return Ok(ApiResponse<OrderDto>.SuccessResponse(result));
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<OrderDto>>>> GetAll()
    {
        var result = await _orderService.GetAllOrdersAsync();
        return Ok(ApiResponse<IReadOnlyList<OrderDto>>.SuccessResponse(result));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}/status")]
    public async Task<ActionResult<ApiResponse<OrderDto>>> UpdateStatus(int id, UpdateOrderStatusDto dto)
    {
        // Accept both named values ("Pending", "Processing", …) and numeric strings ("0", "1", …)
        OrderStatus parsedStatus;
        if (int.TryParse(dto.Status, out var intVal) && Enum.IsDefined(typeof(OrderStatus), intVal))
        {
            parsedStatus = (OrderStatus)intVal;
        }
        else if (!Enum.TryParse<OrderStatus>(dto.Status, ignoreCase: true, out parsedStatus)
                 || !Enum.IsDefined(typeof(OrderStatus), parsedStatus))
        {
            return BadRequest(ApiResponse<object>.FailureResponse(
                $"Invalid order status '{dto.Status}'. Valid values are: {string.Join(", ", Enum.GetNames<OrderStatus>())}."));
        }

        var result = await _orderService.UpdateStatusAsync(id, parsedStatus);
        return Ok(ApiResponse<OrderDto>.SuccessResponse(result, "Order status updated."));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ApiResponse<object>>> Delete(int id)
    {
        await _orderService.DeleteAsync(id);
        return Ok(ApiResponse<object>.SuccessResponse(new { }, "Order deleted successfully."));
    }
}
