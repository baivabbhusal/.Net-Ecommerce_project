using Commerce.Application.Common.Exceptions;
using Commerce.Application.DTOs.Orders;
using Commerce.Application.Interfaces;
using Commerce.Domain.Entities;
using Commerce.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Commerce.Application.Services;

public class OrderService : IOrderService
{
    private readonly IUnitOfWork _unitOfWork;

    public OrderService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<OrderDto> CheckoutAsync(int userId, CheckoutDto dto)
    {
        var cartItems = await _unitOfWork.CartItems.Query()
            .Where(c => c.UserId == userId)
            .ToListAsync();

        if (!cartItems.Any())
            throw new BadRequestException("Your cart is empty.");

        await _unitOfWork.BeginTransactionAsync();
        try
        {
            // Validate stock and lock in prices
            foreach (var item in cartItems)
            {
                var product = await _unitOfWork.Products.GetByIdAsync(item.ProductId)
                    ?? throw new NotFoundException(nameof(Product), item.ProductId);

                if (item.Quantity > product.StockQuantity)
                    throw new BadRequestException($"Only {product.StockQuantity} unit(s) of '{product.Name}' are in stock.");
            }

            var order = new Order
            {
                OrderNumber = GenerateOrderNumber(),
                UserId = userId,
                ShippingAddress = dto.ShippingAddress,
                Status = OrderStatus.Pending,
                PaymentStatus = PaymentStatus.Pending
            };

            decimal total = 0;
            var orderItems = new List<OrderItem>();

            foreach (var item in cartItems)
            {
                var product = await _unitOfWork.Products.GetByIdAsync(item.ProductId)
                    ?? throw new NotFoundException(nameof(Product), item.ProductId);

                var subtotal = item.Quantity * product.Price;
                total += subtotal;

                orderItems.Add(new OrderItem
                {
                    ProductId = item.ProductId,
                    Quantity = item.Quantity,
                    UnitPrice = product.Price,
                    Subtotal = subtotal
                });

                // Deduct stock
                product.StockQuantity -= item.Quantity;
                _unitOfWork.Products.Update(product);
            }

            order.TotalAmount = total;
            order.OrderItems = orderItems;

            await _unitOfWork.Orders.AddAsync(order);

            // Clear cart
            foreach (var item in cartItems)
                _unitOfWork.CartItems.Remove(item);

            await _unitOfWork.SaveChangesAsync();
            await _unitOfWork.CommitTransactionAsync();

            var saved = await _unitOfWork.Orders.Query()
                .Include(o => o.User)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.Product)
                .FirstOrDefaultAsync(o => o.Id == order.Id) ?? order;

            return MapToDto(saved);
        }
        catch
        {
            await _unitOfWork.RollbackTransactionAsync();
            throw;
        }
    }

    public async Task<IReadOnlyList<OrderDto>> GetOrderHistoryAsync(int userId)
    {
        var orders = await _unitOfWork.Orders.Query()
            .Include(o => o.User)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(MapToDto).ToList();
    }

    public async Task<OrderDto> GetByIdAsync(int userId, int orderId, bool isAdmin)
    {
        var order = await _unitOfWork.Orders.Query()
            .Include(o => o.User)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
            .FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw new NotFoundException(nameof(Order), orderId);

        if (!isAdmin && order.UserId != userId)
            throw new NotFoundException(nameof(Order), orderId);

        return MapToDto(order);
    }

    public async Task<IReadOnlyList<OrderDto>> GetAllOrdersAsync()
    {
        var orders = await _unitOfWork.Orders.Query()
            .Include(o => o.User)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(MapToDto).ToList();
    }

    public async Task<OrderDto> UpdateStatusAsync(int orderId, OrderStatus status)
    {
        var order = await _unitOfWork.Orders.Query()
            .Include(o => o.User)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
            .FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw new NotFoundException(nameof(Order), orderId);

        var oldStatus = order.Status;
        order.Status = status;

        if (status == OrderStatus.Delivered)
            order.PaymentStatus = PaymentStatus.Paid;

        // If order is cancelled and was not previously cancelled, restore stock
        if (status == OrderStatus.Cancelled && oldStatus != OrderStatus.Cancelled && order.OrderItems != null)
        {
            foreach (var item in order.OrderItems)
            {
                var product = await _unitOfWork.Products.GetByIdAsync(item.ProductId);
                if (product != null)
                {
                    product.StockQuantity += item.Quantity;
                    _unitOfWork.Products.Update(product);
                }
            }
        }

        _unitOfWork.Orders.Update(order);
        await _unitOfWork.SaveChangesAsync();

        return MapToDto(order);
    }

    public async Task DeleteAsync(int id)
    {
        var order = await _unitOfWork.Orders.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Order), id);

        _unitOfWork.Orders.Remove(order);
        await _unitOfWork.SaveChangesAsync();
    }

    private static string GenerateOrderNumber() =>
        $"ORD-{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid().ToString()[..6].ToUpper()}";

    private static OrderDto MapToDto(Order o) => new()
    {
        Id = o.Id,
        OrderNumber = o.OrderNumber,
        UserId = o.UserId,
        UserEmail = o.User?.Email ?? string.Empty,
        TotalAmount = o.TotalAmount,
        Status = o.Status,
        ShippingAddress = o.ShippingAddress,
        PaymentStatus = o.PaymentStatus,
        CreatedAt = o.CreatedAt,
        OrderItems = o.OrderItems?.Select(oi => new OrderItemDto
        {
            ProductId = oi.ProductId,
            ProductName = oi.Product?.Name ?? string.Empty,
            Quantity = oi.Quantity,
            UnitPrice = oi.UnitPrice,
            Subtotal = oi.Subtotal
        }).ToList() ?? new List<OrderItemDto>()
    };
}
