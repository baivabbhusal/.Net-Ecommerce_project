# Commerce API — Clean Architecture E-Commerce Web API (.NET 8)

An enterprise-grade E-Commerce Web API built with Clean Architecture (Onion/Hexagonal) principles.

## Architecture

```
Commerce.Domain (no dependencies)
    ← Commerce.Application (depends on Domain)
        ← Commerce.Infrastructure (depends on Application & Domain)
            ← Commerce.Api (entry point)
```

- **Commerce.Domain** — Entities, enums, no external dependencies.
- **Commerce.Application** — DTOs, interfaces, business logic/services.
- **Commerce.Infrastructure** — EF Core (SQLite), repositories, JWT, password hashing, DB seeding.
- **Commerce.Api** — Controllers, middleware, Swagger, Program.cs.

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)

## Getting Started

```bash
# 1. Restore dependencies (requires internet access to nuget.org)
dotnet restore Commerce.sln

# 2. Build the solution
dotnet build Commerce.sln

# 3. Run the API
dotnet run --project src/Presentation/Commerce.Api
```

The API will start (by default) at **http://localhost:5057** and automatically:
- Create the SQLite database (`ecommerce.db`) in the API project's working directory
- Seed a default **Admin** account, a sample **Customer** account, 3 categories, and 6 products

Swagger UI opens automatically at: **http://localhost:5057/swagger**

## Default Seeded Accounts

| Role     | Email                   | Password         |
|----------|--------------------------|-------------------|
| Admin    | admin@ecommerce.com      | Admin@123456      |
| Customer | customer@ecommerce.com   | Customer@123456   |

## Authentication

1. `POST /api/auth/login` with the credentials above (or register a new account via `POST /api/auth/register`).
2. Copy the `token` from the response.
3. In Swagger, click **Authorize** (top right) and paste the token as `Bearer <token>` — or just the raw token, depending on your Swagger version prompt.
4. All `[Authorize]`-protected endpoints will now work.

## Key Endpoints

| Method | Endpoint                          | Auth        | Description                        |
|--------|------------------------------------|-------------|-------------------------------------|
| POST   | `/api/auth/register`               | —           | Register a new customer account    |
| POST   | `/api/auth/login`                  | —           | Login, returns JWT                 |
| GET    | `/api/auth/me`                     | User        | Get current user profile           |
| GET    | `/api/products`                    | —           | List products (search/filter/paging)|
| GET    | `/api/products/{id}`               | —           | Get a single product               |
| POST   | `/api/products`                    | Admin       | Create a product                   |
| PUT    | `/api/products/{id}`                | Admin       | Update a product                   |
| DELETE | `/api/products/{id}`                | Admin       | Deactivate a product (soft delete) |
| GET    | `/api/categories`                  | —           | List categories                    |
| POST   | `/api/categories`                  | Admin       | Create a category                  |
| GET    | `/api/cart`                        | User        | Get current user's cart            |
| POST   | `/api/cart/items`                  | User        | Add item to cart                   |
| PUT    | `/api/cart/items/{id}`             | User        | Update cart item quantity          |
| DELETE | `/api/cart/items/{id}`             | User        | Remove item from cart              |
| POST   | `/api/orders/checkout`             | User        | Checkout — creates order, deducts stock |
| GET    | `/api/orders/my`                   | User        | Order history for current user     |
| GET    | `/api/orders`                      | Admin       | List all orders                    |
| PUT    | `/api/orders/{id}/status`          | Admin       | Update order status                |
| POST   | `/api/payments/process`            | User        | Mock payment processor             |

## Notes

- **Persistence**: SQL Server (LocalDB) via EF Core, using `EnsureCreatedAsync()` for out-of-the-box local execution (no migration step required). The default connection string targets `(localdb)\mssqllocaldb`, which ships with Visual Studio. If you'd prefer proper EF Core migrations for production use, install the `dotnet-ef` tool and run:
  ```bash
  dotnet tool install --global dotnet-ef
  dotnet ef migrations add InitialCreate --project src/Infrastructure/Commerce.Infrastructure --startup-project src/Presentation/Commerce.Api
  ```
  Then switch `DbSeeder.SeedAsync` back to `context.Database.MigrateAsync()`.
- **JWT secret**: The `JwtSettings:Secret` in `appsettings.json` is a placeholder for local development only. Replace it with a strong secret (and store it outside source control, e.g. via user-secrets or environment variables) before deploying anywhere real.
- **Stock validation**: Cart and checkout operations validate available stock; checkout deducts stock atomically within a database transaction and rolls back on failure.
- **Payments**: `/api/payments/process` is a mock — no real payment gateway is integrated. It exists to demonstrate a full checkout → payment → status update flow.
