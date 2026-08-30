using Commerce.Application.Common.Exceptions;
using Commerce.Application.DTOs.Cart;
using Commerce.Application.Interfaces;
using Commerce.Domain.Entities;

namespace Commerce.Application.Services;

public class CartService : ICartService
{
    private readonly IUnitOfWork _unitOfWork;

    public CartService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<CartDto> GetCartAsync(int userId)
    {
        var items = _unitOfWork.CartItems.Query().Where(c => c.UserId == userId).ToList();
        return await Task.FromResult(MapToCartDto(items));
    }

    public async Task<CartDto> AddToCartAsync(int userId, AddToCartDto dto)
    {
        var product = await _unitOfWork.Products.GetByIdAsync(dto.ProductId)
            ?? throw new NotFoundException(nameof(Product), dto.ProductId);

        if (!product.IsActive)
            throw new BadRequestException("This product is not currently available.");

        var existing = _unitOfWork.CartItems.Query()
            .FirstOrDefault(c => c.UserId == userId && c.ProductId == dto.ProductId);

        var requestedQuantity = (existing?.Quantity ?? 0) + dto.Quantity;
        if (requestedQuantity > product.StockQuantity)
            throw new BadRequestException($"Only {product.StockQuantity} unit(s) of '{product.Name}' are in stock.");

        if (existing != null)
        {
            existing.Quantity = requestedQuantity;
            existing.UnitPrice = product.Price;
            _unitOfWork.CartItems.Update(existing);
        }
        else
        {
            var cartItem = new CartItem
            {
                UserId = userId,
                ProductId = dto.ProductId,
                Quantity = dto.Quantity,
                UnitPrice = product.Price
            };
            await _unitOfWork.CartItems.AddAsync(cartItem);
        }

        await _unitOfWork.SaveChangesAsync();
        return await GetCartAsync(userId);
    }

    public async Task<CartDto> UpdateCartItemAsync(int userId, int cartItemId, UpdateCartItemDto dto)
    {
        var cartItem = _unitOfWork.CartItems.Query()
            .FirstOrDefault(c => c.Id == cartItemId && c.UserId == userId)
            ?? throw new NotFoundException(nameof(CartItem), cartItemId);

        var product = await _unitOfWork.Products.GetByIdAsync(cartItem.ProductId)
            ?? throw new NotFoundException(nameof(Product), cartItem.ProductId);

        if (dto.Quantity > product.StockQuantity)
            throw new BadRequestException($"Only {product.StockQuantity} unit(s) of '{product.Name}' are in stock.");

        cartItem.Quantity = dto.Quantity;
        _unitOfWork.CartItems.Update(cartItem);
        await _unitOfWork.SaveChangesAsync();

        return await GetCartAsync(userId);
    }

    public async Task RemoveFromCartAsync(int userId, int cartItemId)
    {
        var cartItem = _unitOfWork.CartItems.Query()
            .FirstOrDefault(c => c.Id == cartItemId && c.UserId == userId)
            ?? throw new NotFoundException(nameof(CartItem), cartItemId);

        _unitOfWork.CartItems.Remove(cartItem);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task ClearCartAsync(int userId)
    {
        var items = _unitOfWork.CartItems.Query().Where(c => c.UserId == userId).ToList();
        foreach (var item in items)
            _unitOfWork.CartItems.Remove(item);

        await _unitOfWork.SaveChangesAsync();
    }

    private static CartDto MapToCartDto(List<CartItem> items) => new()
    {
        Items = items.Select(i => new CartItemDto
        {
            Id = i.Id,
            ProductId = i.ProductId,
            ProductName = i.Product?.Name ?? string.Empty,
            ProductImageUrl = i.Product?.ImageUrl,
            Quantity = i.Quantity,
            UnitPrice = i.UnitPrice
        }).ToList()
    };
}
