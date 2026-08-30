# DanfeStore — Production-Ready Next.js E-Commerce Frontend

A modern, high-performance e-commerce web application built with **Next.js (JavaScript, App Router)**, **Tailwind CSS**, and **TanStack React Query**, engineered to integrate seamlessly with the **.NET 10 Web API** running at `http://localhost:5057`.

---

## Features Overview

- **Authentication & Security**:
  - Full JWT authentication (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`).
  - Automatic `Authorization: Bearer <token>` injection via central Axios interceptors.
  - Role-based protection: Admin Suite (`/admin/*`) is restricted to accounts with `role === "Admin"`.
  - Global 401 Unauthorized handling with session cleanup and redirect triggers.
  - 1-Click quick login presets for seeded Admin and Demo User.
- **Product Catalog & Browsing**:
  - Dynamic product catalog with keyword search, category filtering, price range limits, sorting, and pagination (`GET /api/products`).
  - Rich product details view (`/products/[id]`) with live stock counters and quantity stepper.
  - Visual category showcase (`/categories`) linking directly to filtered product collections.
- **Cart & Optimistic State**:
  - React Query cached cart management (`GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/{id}`, `DELETE /api/cart/items/{id}`).
  - Instant optimistic updates for adding items, incrementing/decrementing quantities, and deletions.
- **Checkout & Simulated Payments**:
  - Multi-step checkout with address validation (`POST /api/orders/checkout`).
  - Mock Payment Modal (`POST /api/payments/process`) implementing the business rule:
    - **Even ending card number** (e.g. `4242 4242 4242 4242`) &rarr; **Approved**
    - **Odd ending card number** (e.g. `4242 4242 4242 4241`) &rarr; **Declined**
- **Admin Control Suite**:
  - Complete Product CRUD with auto SKU generation (`generateSku`) and real-time image uploads (`POST /api/images/upload`).
  - Category CRUD with image banner support.
  - Order fulfillment dashboard: review all orders and update shipment status (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`).
- **Developer Experience & QA**:
  - React Testing Library (RTL) + Vitest unit test for `ProductCard` component.
  - Playwright E2E test suite covering the full user flow (Register &rarr; Login &rarr; Add to Cart &rarr; Checkout &rarr; Payment).
  - Ready-to-import Postman Collection (`postman_collection.json`).

---

## Tech Stack

| Technology | Purpose |
| :--- | :--- |
| **Next.js 16 (App Router)** | Framework with React 19, Server & Client Components |
| **JavaScript (ES6+)** | Frontend application logic |
| **Tailwind CSS v4** | Modern responsive design, custom scrollbars, and dark mode support |
| **Axios** | HTTP client with request/response interceptors |
| **TanStack React Query v5** | Server-state caching, background synchronization, and optimistic UI mutations |
| **react-hook-form** | High-performance form state and client-side validation |
| **Lucide React** | Featherweight icons |
| **React Hot Toast** | Non-blocking, glassmorphic toast notifications |
| **Vitest & React Testing Library** | Unit testing for components |
| **Playwright** | End-to-end (E2E) browser automation |

---

## Getting Started

### 1. Prerequisites
- **Node.js**: v18.18+ or v20+ recommended
- **.NET 10 Web API**: Running at `http://localhost:5057`

### 2. Environment Setup
Copy `.env.local.example` to `.env.local`:
```bash
cp .env.local.example .env.local
```

Verify `NEXT_PUBLIC_API_BASE_URL` in `.env.local`:
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5057
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Seeded Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@ecommerce.com` | `Admin@123456` |
| **Customer** | `alice@example.com` | `Secret123` |

> *Tip: The sign-in page includes 1-click **"Seeded Admin"** and **"Sample User"** buttons to auto-fill these credentials.*

---

## Authentication Architecture & Security Tradeoffs

### Token Storage Strategy
This frontend client implements a **JWT Bearer token** workflow:
1. Upon `POST /api/auth/login`, the JWT token is extracted and stored in `localStorage` and memory.
2. The Axios request interceptor attaches `Authorization: Bearer <token>` to all protected outgoing requests.
3. On page load, `GET /api/auth/me` is invoked to retrieve user identity and role claims.

### Security Tradeoffs: `localStorage` vs. `httpOnly` Cookies

| Approach | Advantages | Tradeoffs & Mitigations |
| :--- | :--- | :--- |
| **`localStorage` (Current)** | &bull; Fully stateless client-side handling.<br>&bull; Works out-of-the-box with decoupled backend APIs running on separate ports/domains without CORS cookie restrictions.<br>&bull; No CSRF risk for Bearer headers. | &bull; Accessible via JavaScript, making it susceptible to XSS if malicious scripts are injected.<br>&bull; *Mitigation*: Strictly sanitize all user inputs, use React's built-in JSX escaping, and configure Content Security Policy (CSP). |
| **`httpOnly` Cookie via Next.js Proxy Route** | &bull; Inaccessible to JavaScript (immune to XSS token theft).<br>&bull; Automatically attached by browser to proxy requests. | &bull; Vulnerable to Cross-Site Request Forgery (CSRF). Requires Anti-Forgery CSRF tokens.<br>&bull; Requires maintaining Next.js API proxy routes (`/api/proxy/*`) to forward requests to the .NET backend. |

---

## API Mapping Reference

| Action | HTTP Method & Endpoint | Payload / Parameters |
| :--- | :--- | :--- |
| **Register** | `POST /api/auth/register` | `{"fullName":"Alice","email":"alice@example.com","password":"Secret123"}` |
| **Login** | `POST /api/auth/login` | `{"email":"alice@example.com","password":"Secret123"}` |
| **Profile & Role** | `GET /api/auth/me` | *Requires Bearer Token* |
| **List Categories** | `GET /api/categories` | &mdash; |
| **Create Category** | `POST /api/categories` | `{"name":"Electronics","description":"...","imageUrl":null}` *(Admin)* |
| **List Products** | `GET /api/products` | `?searchTerm=&categoryId=&minPrice=&maxPrice=&sortBy=&pageNumber=&pageSize=` |
| **Product Detail** | `GET /api/products/{id}` | &mdash; |
| **Create Product** | `POST /api/products` | `{"name":"Phone X","description":"...","price":599.99,"stockQuantity":50,"sku":"PHNX-001","imageUrl":"...","categoryId":2}` *(Admin)* |
| **Upload Image** | `POST /api/images/upload` | `multipart/form-data` with field `"file"` *(Admin)* |
| **Get Cart** | `GET /api/cart` | *Requires Bearer Token* |
| **Add to Cart** | `POST /api/cart/items` | `{"productId":10,"quantity":2}` |
| **Update Cart Item** | `PUT /api/cart/items/{id}` | `{"quantity":3}` |
| **Delete Cart Item** | `DELETE /api/cart/items/{id}`| &mdash; |
| **Clear Cart** | `DELETE /api/cart` | &mdash; |
| **Checkout** | `POST /api/orders/checkout` | `{"shippingAddress":"123 Main St"}` |
| **My Orders** | `GET /api/orders/my` | *Requires Bearer Token* |
| **Update Order Status** | `PUT /api/orders/{id}/status`| `{"status":"Shipped"}` *(Admin)* |
| **Process Payment** | `POST /api/payments/process` | `{"orderId":5,"cardNumber":"4242424242424242"}` *(Even: Approved, Odd: Declined)* |

---

## Running Tests

### Unit Tests (Vitest + React Testing Library)
Run the unit test suite verifying `ProductCard` rendering, currency formatting, stock badges, and click handling:
```bash
npm run test
```

### E2E Tests (Playwright)
Run the automated end-to-end user purchase flow (Register &rarr; Login &rarr; Add to Cart &rarr; Checkout &rarr; Payment):
```bash
npm run test:e2e
```

### Code Formatting (Prettier)
Format all source files:
```bash
npm run format
```

---

## Postman Collection

A complete, pre-configured collection is included in [`postman_collection.json`](./postman_collection.json).
Import this file directly into Postman to test and interact with the .NET backend endpoints. It includes automatic JWT token extraction upon login!
