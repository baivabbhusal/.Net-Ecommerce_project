using System.ComponentModel.DataAnnotations;

namespace Commerce.Application.DTOs.Products;

public class ProductImageDto
{
    public int Id { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public bool IsPrimary { get; set; }
    public int DisplayOrder { get; set; }
}

/// <summary>Lightweight nested category object for frontend compatibility (e.g. product.category.name).</summary>
public class ProductCategoryDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
}

public class ProductDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public int StockQuantity { get; set; }
    public string SKU { get; set; } = string.Empty;

    // Primary image — kept for backward compat with cart/order lines and list views.
    public string? ImageUrl { get; set; }

    // Full gallery ordered by DisplayOrder, max 5 entries.
    public List<ProductImageDto> Images { get; set; } = new();

    // Convenience flat list of URLs derived from Images for frontend compatibility.
    public List<string> ImageUrls { get; set; } = new();

    public bool IsActive { get; set; }
    public int? CategoryId { get; set; }

    // Flat string kept for backward compat.
    public string CategoryName { get; set; } = string.Empty;

    // Nested category object so the frontend can reference product.category.name
    public ProductCategoryDto? Category { get; set; }

    public double AverageRating { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateProductDto
{
    [Required, StringLength(200)]
    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    [Range(0.01, double.MaxValue)]
    public decimal Price { get; set; }

    [Range(0, int.MaxValue)]
    public int StockQuantity { get; set; }

    [Required]
    public string SKU { get; set; } = string.Empty;

    // URLs returned by POST /api/images/upload (Cloudinary or local fallback). Max 5, first = primary.
    [MaxLength(5, ErrorMessage = "A product can have at most 5 images.")]
    public List<string>? ImageUrls { get; set; }

    [Required]
    public int CategoryId { get; set; }
}

public class UpdateProductDto
{
    [Required, StringLength(200)]
    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    [Range(0.01, double.MaxValue)]
    public decimal Price { get; set; }

    [Range(0, int.MaxValue)]
    public int StockQuantity { get; set; }

    // Optional: when provided, fully replaces the product's image set (max 5, first = primary).
    // Leave null to keep existing images untouched; send an empty array to clear all images.
    [MaxLength(5, ErrorMessage = "A product can have at most 5 images.")]
    public List<string>? ImageUrls { get; set; }

    [Required]
    public int CategoryId { get; set; }

    public bool IsActive { get; set; }
}

public class ProductQueryParameters
{
    public string? SearchTerm { get; set; }
    public int? CategoryId { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public string? SortBy { get; set; } // "price_asc", "price_desc", "name", "newest"
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
