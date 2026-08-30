using Commerce.Application.Common;
using Commerce.Application.Common.Exceptions;
using Commerce.Application.DTOs.Products;
using Commerce.Application.Interfaces;
using Commerce.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Commerce.Application.Services;

public class ProductService : IProductService
{
    private const int MaxImagesPerProduct = 5;

    private readonly IUnitOfWork _unitOfWork;

    public ProductService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<PagedResult<ProductDto>> GetAllAsync(ProductQueryParameters parameters)
    {
        var query = _unitOfWork.Products.Query()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Reviews)
            .Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
        {
            var term = parameters.SearchTerm.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(term)
                || (p.Description != null && p.Description.ToLower().Contains(term)));
        }

        if (parameters.CategoryId.HasValue)
            query = query.Where(p => p.CategoryId == parameters.CategoryId.Value);

        if (parameters.MinPrice.HasValue)
            query = query.Where(p => p.Price >= parameters.MinPrice.Value);

        if (parameters.MaxPrice.HasValue)
            query = query.Where(p => p.Price <= parameters.MaxPrice.Value);

        query = parameters.SortBy switch
        {
            "price_asc" => query.OrderBy(p => p.Price),
            "price_desc" => query.OrderByDescending(p => p.Price),
            "name" => query.OrderBy(p => p.Name),
            "newest" => query.OrderByDescending(p => p.CreatedAt),
            _ => query.OrderByDescending(p => p.CreatedAt)
        };

        var totalCount = await query.CountAsync();

        var pageNumber = parameters.PageNumber < 1 ? 1 : parameters.PageNumber;
        var pageSize = parameters.PageSize < 1 ? 10 : parameters.PageSize;

        // Materialize first (EF can't translate the MapToDto method call into SQL), then project in memory.
        var entities = await query
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var items = entities.Select(MapToDto).ToList();

        return new PagedResult<ProductDto>
        {
            Items = items,
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = totalCount
        };
    }

    public async Task<ProductDto> GetByIdAsync(int id)
    {
        var product = await _unitOfWork.Products.Query()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Reviews)
            .FirstOrDefaultAsync(p => p.Id == id)
            ?? throw new NotFoundException(nameof(Product), id);

        return MapToDto(product);
    }

    public async Task<ProductDto> CreateAsync(CreateProductDto dto)
    {
        var categoryExists = await _unitOfWork.Categories.ExistsAsync(c => c.Id == dto.CategoryId);
        if (!categoryExists)
            throw new BadRequestException("The specified category does not exist.");

        var skuExists = await _unitOfWork.Products.ExistsAsync(p => p.SKU == dto.SKU);
        if (skuExists)
            throw new BadRequestException("A product with this SKU already exists.");

        var imageUrls = ValidateAndCleanImageUrls(dto.ImageUrls);

        var product = new Product
        {
            Name = dto.Name,
            Description = dto.Description,
            Price = dto.Price,
            StockQuantity = dto.StockQuantity,
            SKU = dto.SKU,
            CategoryId = dto.CategoryId,
            IsActive = true,
            Images = BuildImageEntities(imageUrls),
            ImageUrl = imageUrls.Count > 0 ? imageUrls[0] : null
        };

        await _unitOfWork.Products.AddAsync(product);
        await _unitOfWork.SaveChangesAsync();

        var saved = await _unitOfWork.Products.Query()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == product.Id) ?? product;

        return MapToDto(saved);
    }

    public async Task<ProductDto> UpdateAsync(int id, UpdateProductDto dto)
    {
        var product = await _unitOfWork.Products.Query()
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == id)
            ?? throw new NotFoundException(nameof(Product), id);

        var categoryExists = await _unitOfWork.Categories.ExistsAsync(c => c.Id == dto.CategoryId);
        if (!categoryExists)
            throw new BadRequestException("The specified category does not exist.");

        product.Name = dto.Name;
        product.Description = dto.Description;
        product.Price = dto.Price;
        product.StockQuantity = dto.StockQuantity;
        product.CategoryId = dto.CategoryId;
        product.IsActive = dto.IsActive;

        // dto.ImageUrls == null -> leave existing images untouched.
        // dto.ImageUrls == [] or a new list -> replace the whole image set (max 5).
        if (dto.ImageUrls != null)
        {
            var imageUrls = ValidateAndCleanImageUrls(dto.ImageUrls);

            product.Images.Clear(); // EF Core deletes the orphaned rows on SaveChanges (required FK relationship).
            foreach (var image in BuildImageEntities(imageUrls))
                product.Images.Add(image);

            product.ImageUrl = imageUrls.Count > 0 ? imageUrls[0] : null;
        }

        _unitOfWork.Products.Update(product);
        await _unitOfWork.SaveChangesAsync();

        var saved = await _unitOfWork.Products.Query()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == product.Id) ?? product;

        return MapToDto(saved);
    }

    public async Task DeleteAsync(int id)
    {
        var product = await _unitOfWork.Products.Query()
            .Include(p => p.Images)
            .Include(p => p.Reviews)
            .Include(p => p.CartItems)
            .Include(p => p.OrderItems)
            .FirstOrDefaultAsync(p => p.Id == id)
            ?? throw new NotFoundException(nameof(Product), id);

        // If product has been ordered, soft delete to preserve order history integrity
        if (product.OrderItems.Any())
        {
            product.IsActive = false;
            _unitOfWork.Products.Update(product);
        }
        else
        {
            // If never ordered, permanently delete to avoid orphaned data
            _unitOfWork.Products.Remove(product);
        }

        await _unitOfWork.SaveChangesAsync();
    }

    private static List<string> ValidateAndCleanImageUrls(List<string>? imageUrls)
    {
        if (imageUrls == null)
            return new List<string>();

        var cleaned = imageUrls
            .Where(u => !string.IsNullOrWhiteSpace(u))
            .Select(u => u.Trim())
            .Distinct()
            .ToList();

        if (cleaned.Count > MaxImagesPerProduct)
            throw new BadRequestException($"A product can have at most {MaxImagesPerProduct} images.");

        return cleaned;
    }

    private static List<ProductImage> BuildImageEntities(List<string> imageUrls)
    {
        return imageUrls
            .Select((url, index) => new ProductImage
            {
                ImageUrl = url,
                DisplayOrder = index,
                IsPrimary = index == 0
            })
            .ToList();
    }

    private static ProductDto MapToDto(Product p)
    {
        var orderedImages = (p.Images ?? new List<ProductImage>())
            .OrderBy(i => i.DisplayOrder)
            .ToList();

        var imageUrls = orderedImages
            .Select(i => i.ImageUrl)
            .Where(url => !string.IsNullOrWhiteSpace(url))
            .ToList();

        // If ImageUrl is not explicitly set, fall back to first image in gallery
        var primaryImageUrl = !string.IsNullOrWhiteSpace(p.ImageUrl)
            ? p.ImageUrl
            : imageUrls.FirstOrDefault();

        return new ProductDto
        {
            Id = p.Id,
            Name = p.Name,
            Description = p.Description,
            Price = p.Price,
            StockQuantity = p.StockQuantity,
            SKU = p.SKU,
            ImageUrl = primaryImageUrl,
            Images = orderedImages.Select(i => new ProductImageDto
            {
                Id = i.Id,
                ImageUrl = i.ImageUrl,
                IsPrimary = i.IsPrimary,
                DisplayOrder = i.DisplayOrder
            }).ToList(),
            ImageUrls = imageUrls,
            IsActive = p.IsActive,
            CategoryId = p.CategoryId,
            CategoryName = p.Category?.Name ?? string.Empty,
            Category = p.Category != null
                ? new ProductCategoryDto { Id = p.Category.Id, Name = p.Category.Name }
                : (p.CategoryId.HasValue ? new ProductCategoryDto { Id = p.CategoryId.Value, Name = string.Empty } : null),
            AverageRating = p.Reviews != null && p.Reviews.Any() ? p.Reviews.Average(r => r.Rating) : 0,
            CreatedAt = p.CreatedAt
        };
    }

}
