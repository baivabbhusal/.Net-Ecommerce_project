using Commerce.Application.Common;
using Commerce.Application.DTOs.Cart;
using Commerce.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Commerce.Api.Controllers;

[Authorize]
[Route("api/[controller]")]
public class CartController : BaseApiController
{
    private readonly ICartService _cartService;

    public CartController(ICartService cartService)
    {
        _cartService = cartService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<CartDto>>> GetCart()
    {
        var result = await _cartService.GetCartAsync(CurrentUserId);
        return Ok(ApiResponse<CartDto>.SuccessResponse(result));
    }

    [HttpPost("items")]
    public async Task<ActionResult<ApiResponse<CartDto>>> AddToCart(AddToCartDto dto)
    {
        var result = await _cartService.AddToCartAsync(CurrentUserId, dto);
        return Ok(ApiResponse<CartDto>.SuccessResponse(result, "Item added to cart."));
    }

    [HttpPut("items/{cartItemId:int}")]
    public async Task<ActionResult<ApiResponse<CartDto>>> UpdateCartItem(int cartItemId, UpdateCartItemDto dto)
    {
        var result = await _cartService.UpdateCartItemAsync(CurrentUserId, cartItemId, dto);
        return Ok(ApiResponse<CartDto>.SuccessResponse(result, "Cart item updated."));
    }

    [HttpDelete("items/{cartItemId:int}")]
    public async Task<ActionResult<ApiResponse<object>>> RemoveFromCart(int cartItemId)
    {
        await _cartService.RemoveFromCartAsync(CurrentUserId, cartItemId);
        return Ok(ApiResponse<object>.SuccessResponse(new { }, "Item removed from cart."));
    }

    [HttpDelete]
    public async Task<ActionResult<ApiResponse<object>>> ClearCart()
    {
        await _cartService.ClearCartAsync(CurrentUserId);
        return Ok(ApiResponse<object>.SuccessResponse(new { }, "Cart cleared."));
    }
}
