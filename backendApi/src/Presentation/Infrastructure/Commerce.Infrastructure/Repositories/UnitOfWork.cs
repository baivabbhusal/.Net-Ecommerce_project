using Commerce.Application.Interfaces;
using Commerce.Domain.Entities;
using Commerce.Infrastructure.Data;
using Microsoft.EntityFrameworkCore.Storage;

namespace Commerce.Infrastructure.Repositories;

public class UnitOfWork : IUnitOfWork
{
    private readonly CommerceDbContext _context;
    private IDbContextTransaction? _transaction;

    private IRepository<User>? _users;
    private IRepository<Category>? _categories;
    private IRepository<Product>? _products;
    private IRepository<CartItem>? _cartItems;
    private IRepository<Order>? _orders;
    private IRepository<OrderItem>? _orderItems;
    private IRepository<Review>? _reviews;

    public UnitOfWork(CommerceDbContext context)
    {
        _context = context;
    }

    public IRepository<User> Users => _users ??= new GenericRepository<User>(_context);
    public IRepository<Category> Categories => _categories ??= new GenericRepository<Category>(_context);
    public IRepository<Product> Products => _products ??= new GenericRepository<Product>(_context);
    public IRepository<CartItem> CartItems => _cartItems ??= new GenericRepository<CartItem>(_context);
    public IRepository<Order> Orders => _orders ??= new GenericRepository<Order>(_context);
    public IRepository<OrderItem> OrderItems => _orderItems ??= new GenericRepository<OrderItem>(_context);
    public IRepository<Review> Reviews => _reviews ??= new GenericRepository<Review>(_context);

    public async Task<int> SaveChangesAsync() => await _context.SaveChangesAsync();

    public async Task BeginTransactionAsync()
    {
        _transaction = await _context.Database.BeginTransactionAsync();
    }

    public async Task CommitTransactionAsync()
    {
        try
        {
            if (_transaction != null)
                await _transaction.CommitAsync();
        }
        finally
        {
            if (_transaction != null)
            {
                await _transaction.DisposeAsync();
                _transaction = null;
            }
        }
    }

    public async Task RollbackTransactionAsync()
    {
        try
        {
            if (_transaction != null)
                await _transaction.RollbackAsync();
        }
        finally
        {
            if (_transaction != null)
            {
                await _transaction.DisposeAsync();
                _transaction = null;
            }
        }
    }

    public void Dispose()
    {
        _transaction?.Dispose();
        _context.Dispose();
        GC.SuppressFinalize(this);
    }
}
