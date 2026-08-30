using Commerce.Application.Interfaces;
using Commerce.Domain.Entities;
using Commerce.Domain.Enums;
using Commerce.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Commerce.Infrastructure.Seeding;

public static class DbSeeder
{
    public static async Task SeedAsync(CommerceDbContext context, IPasswordHasher passwordHasher)
    {
        await context.Database.EnsureCreatedAsync();

        try
        {
            await context.Database.ExecuteSqlRawAsync("ALTER TABLE Products ALTER COLUMN CategoryId INT NULL;");
        }
        catch
        {
            // Ignore if already nullable or not applicable
        }

        if (!await context.Users.AnyAsync())
        {
            context.Users.AddRange(
                new User
                {
                    FullName = "System Admin",
                    Email = "admin@ecommerce.com",
                    PasswordHash = passwordHasher.Hash("Admin@123456"),
                    Role = UserRole.Admin
                },
                new User
                {
                    FullName = "Sample Customer",
                    Email = "customer@ecommerce.com",
                    PasswordHash = passwordHasher.Hash("Customer@123456"),
                    Role = UserRole.Customer
                }
            );
            await context.SaveChangesAsync();
        }

        if (!await context.Categories.AnyAsync())
        {
            var electronics = new Category { Name = "Electronics", Description = "Phones, laptops, and gadgets" };
            var apparel = new Category { Name = "Apparel", Description = "Clothing and accessories" };
            var homeGoods = new Category { Name = "Home & Living", Description = "Furniture and home essentials" };

            context.Categories.AddRange(electronics, apparel, homeGoods);
            await context.SaveChangesAsync();

            context.Products.AddRange(
                new Product
                {
                    Name = "Wireless Headphones",
                    Description = "Over-ear Bluetooth headphones with noise cancellation",
                    Price = 79.99m,
                    StockQuantity = 50,
                    SKU = "ELEC-HP-001",
                    CategoryId = electronics.Id,
                    IsActive = true
                },
                new Product
                {
                    Name = "Smartphone Stand",
                    Description = "Adjustable aluminum phone stand",
                    Price = 15.49m,
                    StockQuantity = 120,
                    SKU = "ELEC-ST-002",
                    CategoryId = electronics.Id,
                    IsActive = true
                },
                new Product
                {
                    Name = "Cotton T-Shirt",
                    Description = "Classic fit, 100% cotton",
                    Price = 12.99m,
                    StockQuantity = 200,
                    SKU = "APRL-TS-001",
                    CategoryId = apparel.Id,
                    IsActive = true
                },
                new Product
                {
                    Name = "Denim Jacket",
                    Description = "Unisex classic denim jacket",
                    Price = 45.00m,
                    StockQuantity = 60,
                    SKU = "APRL-JK-002",
                    CategoryId = apparel.Id,
                    IsActive = true
                },
                new Product
                {
                    Name = "Ceramic Vase",
                    Description = "Handcrafted decorative vase",
                    Price = 24.99m,
                    StockQuantity = 40,
                    SKU = "HOME-VS-001",
                    CategoryId = homeGoods.Id,
                    IsActive = true
                },
                new Product
                {
                    Name = "Throw Pillow Set",
                    Description = "Set of 2 decorative throw pillows",
                    Price = 29.99m,
                    StockQuantity = 75,
                    SKU = "HOME-PL-002",
                    CategoryId = homeGoods.Id,
                    IsActive = true
                }
            );

            await context.SaveChangesAsync();
        }
    }
}
