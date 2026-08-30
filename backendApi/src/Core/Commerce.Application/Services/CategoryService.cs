using Commerce.Application.Common.Exceptions;
using Commerce.Application.DTOs.Categories;
using Commerce.Application.Interfaces;
using Commerce.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Commerce.Application.Services;

public class CategoryService : ICategoryService
{
    private readonly IUnitOfWork _unitOfWork;

    public CategoryService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<IReadOnlyList<CategoryDto>> GetAllAsync()
    {
        var categories = await _unitOfWork.Categories.Query()
            .Select(MapProjection())
            .ToListAsync();
        return categories;
    }

    public async Task<CategoryDto> GetByIdAsync(int id)
    {
        var category = await _unitOfWork.Categories.Query()
            .Include(c => c.Products)
            .FirstOrDefaultAsync(c => c.Id == id)
            ?? throw new NotFoundException(nameof(Category), id);

        return MapToDto(category);
    }

    public async Task<CategoryDto> CreateAsync(CreateCategoryDto dto)
    {
        var exists = await _unitOfWork.Categories.ExistsAsync(c => c.Name == dto.Name);
        if (exists)
            throw new BadRequestException("A category with this name already exists.");

        var category = new Category
        {
            Name = dto.Name,
            Description = dto.Description,
            ImageUrl = dto.ImageUrl
        };

        await _unitOfWork.Categories.AddAsync(category);
        await _unitOfWork.SaveChangesAsync();

        return MapToDto(category);
    }

    public async Task<CategoryDto> UpdateAsync(int id, CreateCategoryDto dto)
    {
        var category = await _unitOfWork.Categories.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Category), id);

        category.Name = dto.Name;
        category.Description = dto.Description;
        category.ImageUrl = dto.ImageUrl;

        _unitOfWork.Categories.Update(category);
        await _unitOfWork.SaveChangesAsync();

        return MapToDto(category);
    }

    public async Task DeleteAsync(int id)
    {
        var category = await _unitOfWork.Categories.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Category), id);

        // Prevent deletion if active products are still assigned to this category
        var hasActiveProducts = await _unitOfWork.Products.ExistsAsync(p => p.CategoryId == id && p.IsActive);
        if (hasActiveProducts)
            throw new BadRequestException(
                $"Cannot delete category '{category.Name}' because it still has active products assigned to it. " +
                "Please reassign or delete the products first.");

        // For inactive products in this category:
        // - If ordered in the past, unlink category (set CategoryId = null) to preserve order history integrity
        // - If never ordered, permanently delete the product record
        var products = await _unitOfWork.Products.Query()
            .Include(p => p.Images)
            .Include(p => p.Reviews)
            .Include(p => p.CartItems)
            .Include(p => p.OrderItems)
            .Where(p => p.CategoryId == id)
            .ToListAsync();

        foreach (var p in products)
        {
            if (p.OrderItems.Any())
            {
                p.CategoryId = null;
                _unitOfWork.Products.Update(p);
            }
            else
            {
                _unitOfWork.Products.Remove(p);
            }
        }

        _unitOfWork.Categories.Remove(category);
        await _unitOfWork.SaveChangesAsync();
    }

    private static CategoryDto MapToDto(Category c) => new()
    {
        Id = c.Id,
        Name = c.Name,
        Description = c.Description,
        ImageUrl = c.ImageUrl,
        ProductCount = c.Products?.Count(p => p.IsActive) ?? 0
    };

    private static System.Linq.Expressions.Expression<Func<Category, CategoryDto>> MapProjection() => c => new CategoryDto
    {
        Id = c.Id,
        Name = c.Name,
        Description = c.Description,
        ImageUrl = c.ImageUrl,
        ProductCount = c.Products.Count(p => p.IsActive)
    };
}
