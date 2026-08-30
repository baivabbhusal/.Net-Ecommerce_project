using Commerce.Domain.Common;

namespace Commerce.Domain.Entities;

public class ProductImage : BaseEntity
{
    public string ImageUrl { get; set; } = string.Empty;

    // Cloudinary public id (null when the image was stored on local disk instead)
    public string? PublicId { get; set; }

    public int DisplayOrder { get; set; }
    public bool IsPrimary { get; set; }

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
}
