using Commerce.Application.Common;
using Commerce.Application.DTOs.Auth;
using Commerce.Application.DTOs.Cart;
using Commerce.Application.DTOs.Categories;
using Commerce.Application.DTOs.Orders;
using Commerce.Application.DTOs.Products;
using Commerce.Domain.Entities;
using Commerce.Domain.Enums;

namespace Commerce.Application.Interfaces;

public interface ITokenService
{
    string GenerateToken(User user, out DateTime expiresAt);
}

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
}

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request);
    Task<AuthResponseDto> LoginAsync(LoginRequestDto request);
    Task<UserDto> GetCurrentUserAsync(int userId);
}

public interface ICategoryService
{
    Task<IReadOnlyList<CategoryDto>> GetAllAsync();
    Task<CategoryDto> GetByIdAsync(int id);
    Task<CategoryDto> CreateAsync(CreateCategoryDto dto);
    Task<CategoryDto> UpdateAsync(int id, CreateCategoryDto dto);
    Task DeleteAsync(int id);
}

public interface IProductService
{
    Task<PagedResult<ProductDto>> GetAllAsync(ProductQueryParameters parameters);
    Task<ProductDto> GetByIdAsync(int id);
    Task<ProductDto> CreateAsync(CreateProductDto dto);
    Task<ProductDto> UpdateAsync(int id, UpdateProductDto dto);
    Task DeleteAsync(int id);
}

public interface ICartService
{
    Task<CartDto> GetCartAsync(int userId);
    Task<CartDto> AddToCartAsync(int userId, AddToCartDto dto);
    Task<CartDto> UpdateCartItemAsync(int userId, int cartItemId, UpdateCartItemDto dto);
    Task RemoveFromCartAsync(int userId, int cartItemId);
    Task ClearCartAsync(int userId);
}

public interface IOrderService
{
    Task<OrderDto> CheckoutAsync(int userId, CheckoutDto dto);
    Task<IReadOnlyList<OrderDto>> GetOrderHistoryAsync(int userId);
    Task<OrderDto> GetByIdAsync(int userId, int orderId, bool isAdmin);
    Task<IReadOnlyList<OrderDto>> GetAllOrdersAsync();
    Task<OrderDto> UpdateStatusAsync(int orderId, OrderStatus status);
    Task DeleteAsync(int id);
}
