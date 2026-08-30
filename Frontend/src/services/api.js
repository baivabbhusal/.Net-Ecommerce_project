import axios from 'axios';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5057';

/**
 * Custom event for triggering unauthorized / logout flow
 */
export const AUTH_UNAUTHORIZED_EVENT = 'auth:unauthorized';

/**
 * Central Axios Instance
 *
 * IMPORTANT: Do NOT set a default 'Content-Type' header here.
 * Axios auto-detects FormData and sets 'multipart/form-data; boundary=...'
 * automatically. A hardcoded 'application/json' default (or a manually-set
 * multipart header without a boundary) is the #1 cause of 415 errors on
 * file uploads.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Request Interceptor: Attach JWT Bearer Token
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Normalizes a raw product object returned by the .NET API into the shape
 * the Next.js frontend expects:
 *   - product.imageUrls  →  flat string[] derived from product.images[] (if not already present)
 *   - product.category   →  nested { id, name } object derived from product.categoryName
 *   - product.sku        →  lower-cased alias for product.SKU (C# PascalCase)
 */
const normalizeProduct = (p) => {
  if (!p || typeof p !== 'object') return p;

  // imageUrls: backend now returns this directly; fall back to deriving from images[]
  const imageUrls =
    Array.isArray(p.imageUrls) && p.imageUrls.length > 0
      ? p.imageUrls
      : Array.isArray(p.images)
        ? p.images.map((img) => (typeof img === 'string' ? img : img?.imageUrl)).filter(Boolean)
        : p.imageUrl
          ? [p.imageUrl]
          : [];

  // category nested object — backend returns { id, name } directly now;
  // fall back to constructing from flat categoryName / categoryId fields.
  const category =
    p.category && typeof p.category === 'object'
      ? p.category
      : { id: p.categoryId ?? 0, name: p.categoryName ?? '' };

  return {
    ...p,
    sku: p.sku ?? p.SKU ?? '',
    imageUrl: p.imageUrl ?? imageUrls[0] ?? '',
    imageUrls,
    images: Array.isArray(p.images) ? p.images : [],
    category,
  };
};

// Response Interceptor: Unwrap ApiResponse<T> & handle errors
apiClient.interceptors.response.use(
  (response) => {
    const d = response.data;
    // Unwrap ApiResponse<T>: { success: true/false, data: T, message: string }
    if (d && typeof d === 'object' && 'success' in d) {
      // Even if success is false, pass data through — error handler will deal with status codes
      return d.data !== undefined ? d.data : d;
    }
    return d;
  },
  (error) => {
    if (typeof window !== 'undefined' && error.response?.status === 401) {
      // Don't auto-redirect if we're on auth pages or performing admin mutations where we want to show inline toast errors
      const isAuthPath =
        window.location.pathname.includes('/auth/login') ||
        window.location.pathname.includes('/auth/register');
      const isInitialAuthCheck = error.config?.url?.includes('/api/auth/me');

      // Only dispatch global unauthorized event on primary auth verification or non-admin read requests
      if (!isAuthPath && isInitialAuthCheck) {
        window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
      }
    }

    // Extract cleanest error message
    let message = 'An unexpected error occurred';
    if (error.response?.data) {
      const data = error.response.data;
      if (typeof data === 'string') {
        message = data;
      } else if (data.errors) {
        if (Array.isArray(data.errors)) {
          message = data.errors.join(', ');
        } else if (typeof data.errors === 'object') {
          message = Object.entries(data.errors)
            .map(([field, errs]) => {
              const str = Array.isArray(errs) ? errs.join(', ') : String(errs);
              return `${field}: ${str}`;
            })
            .join(' | ');
        }
      } else if (data.message) {
        message = data.message;
      } else if (data.title) {
        message = data.title;
      }
    } else if (error.message) {
      message = error.message;
    }

    // Surface the actual content-type mismatch clearly for 415s during dev
    if (error.response?.status === 415) {
      const sentType = error.config?.headers?.['Content-Type'] || 'unknown';
      message = `${message} (415 Unsupported Media Type — request was sent as "${sentType}". Check that the backend endpoint accepts this content type.)`;
    }

    const enhancedError = new Error(message);
    enhancedError.status = error.response?.status;
    enhancedError.originalError = error;
    return Promise.reject(enhancedError);
  }
);

/* =========================================================================
   AUTH API
   ========================================================================= */
export const authApi = {
  register: (payload) => apiClient.post('/api/auth/register', payload),
  login: (payload) => apiClient.post('/api/auth/login', payload),
  getMe: () => apiClient.get('/api/auth/me'),
};

export const EXCLUDED_CATEGORY_KEYWORDS = [];

export const isCategoryAllowed = (cat) => {
  if (!cat) return false;
  return true;
};


/* =========================================================================
   CATEGORIES API
   ========================================================================= */
export const categoryApi = {
  getAll: async () => {
    const res = await apiClient.get('/api/categories');
    return Array.isArray(res) ? res : res?.items || res?.data || [];
  },
  getById: (id) => apiClient.get(`/api/categories/${id}`),
  create: async (payload) => {
    let finalImageUrl = null;
    if (payload.imageUrl) {
      if (typeof File !== 'undefined' && payload.imageUrl instanceof File) {
        const uploaded = await imageApi.uploadMany([payload.imageUrl]);
        finalImageUrl = uploaded[0] || null;
      } else if (Array.isArray(payload.imageUrl)) {
        const file = payload.imageUrl.find(
          (item) => typeof File !== 'undefined' && item instanceof File
        );
        if (file) {
          const uploaded = await imageApi.uploadMany([file]);
          finalImageUrl = uploaded[0] || null;
        } else {
          const str = payload.imageUrl.find(
            (item) => typeof item === 'string' && item.trim()
          );
          finalImageUrl = str ? str.trim() : null;
        }
      } else if (typeof payload.imageUrl === 'string' && payload.imageUrl.trim()) {
        finalImageUrl = payload.imageUrl.trim();
      }
    }

    const cleanPayload = {
      name: payload.name?.trim() || '',
      description: payload.description?.trim() || null,
      imageUrl: finalImageUrl,
    };
    return apiClient.post('/api/categories', cleanPayload);
  },
  update: async (id, payload) => {
    let finalImageUrl = null;
    if (payload.imageUrl) {
      if (typeof File !== 'undefined' && payload.imageUrl instanceof File) {
        const uploaded = await imageApi.uploadMany([payload.imageUrl]);
        finalImageUrl = uploaded[0] || null;
      } else if (Array.isArray(payload.imageUrl)) {
        const file = payload.imageUrl.find(
          (item) => typeof File !== 'undefined' && item instanceof File
        );
        if (file) {
          const uploaded = await imageApi.uploadMany([file]);
          finalImageUrl = uploaded[0] || null;
        } else {
          const str = payload.imageUrl.find(
            (item) => typeof item === 'string' && item.trim()
          );
          finalImageUrl = str ? str.trim() : null;
        }
      } else if (typeof payload.imageUrl === 'string' && payload.imageUrl.trim()) {
        finalImageUrl = payload.imageUrl.trim();
      }
    }

    const cleanPayload = {
      name: payload.name?.trim() || '',
      description: payload.description?.trim() || null,
      imageUrl: finalImageUrl,
    };
    return apiClient.put(`/api/categories/${id}`, cleanPayload);
  },
  delete: (id) => apiClient.delete(`/api/categories/${id}`),
};

/* =========================================================================
   PRODUCTS API
   ========================================================================= */

/**
 * Returns true only if payload.images contains at least one real File/Blob.
 * When true, we must upload images first, then send JSON to the product endpoint.
 */
const hasRawFileImages = (payload = {}) =>
  Array.isArray(payload.images) &&
  payload.images.some(
    (f) => typeof File !== 'undefined' && f instanceof File
  );

export const productApi = {
  /**
   * List products with search, filters, sorting, and pagination.
   * GET /api/products?searchTerm=&categoryId=&minPrice=&maxPrice=&sortBy=&pageNumber=&pageSize=
   * Normalizes each product in the result so that imageUrls[] and category.name are always present.
   */
  getAll: async (params = {}) => {
    const cleanParams = Object.entries(params).reduce((acc, [key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        acc[key] = value;
      }
      return acc;
    }, {});
    const result = await apiClient.get('/api/products', { params: cleanParams });
    // Normalize paged result or raw array
    if (result && Array.isArray(result.items)) {
      return { ...result, items: result.items.map(normalizeProduct) };
    }
    if (Array.isArray(result)) {
      return result.map(normalizeProduct);
    }
    return result;
  },

  /**
   * Get product by ID — normalizes to ensure imageUrls[] and category.name exist.
   * GET /api/products/{id}
   */
  getById: async (id) => {
    const result = await apiClient.get(`/api/products/${id}`);
    return normalizeProduct(result);
  },

  /**
   * Create product (Admin)
   * POST /api/products  →  always sends plain JSON.
   */
  create: async (payload) => {
    let existingUrls = [
      ...(Array.isArray(payload.ImageUrls) ? payload.ImageUrls : []),
      ...(Array.isArray(payload.imageUrls) ? payload.imageUrls : []),
      ...(payload.imageUrl && typeof payload.imageUrl === 'string' ? [payload.imageUrl] : []),
    ].filter((u) => typeof u === 'string' && u.trim() && !u.includes('placehold.co'));

    if (hasRawFileImages(payload)) {
      const rawFiles = payload.images.filter(
        (f) => typeof File !== 'undefined' && f instanceof File
      );
      const uploaded = await imageApi.uploadMany(rawFiles);
      existingUrls = [...existingUrls, ...uploaded];
    }

    let finalUrls = [...new Set(existingUrls)];
    if (finalUrls.length === 0) {
      finalUrls = [
        `https://placehold.co/600x400/18181b/ffffff?text=${encodeURIComponent(
          payload.name || 'Product'
        )}`,
      ];
    }

    const jsonPayload = {
      name: payload.name,
      description: payload.description ?? '',
      price: payload.price,
      stockQuantity: payload.stockQuantity,
      sku: payload.sku,
      categoryId: payload.categoryId,
      isActive: payload.isActive ?? true,
      imageUrls: finalUrls.slice(0, 5), // backend max 5
    };

    const result = await apiClient.post('/api/products', jsonPayload);
    return normalizeProduct(result);
  },

  /**
   * Update product (Admin)
   * PUT /api/products/{id}  →  always sends plain JSON.
   */
  update: async (id, payload) => {
    let existingUrls = [
      ...(Array.isArray(payload.ImageUrls) ? payload.ImageUrls : []),
      ...(Array.isArray(payload.imageUrls) ? payload.imageUrls : []),
      ...(payload.imageUrl && typeof payload.imageUrl === 'string' ? [payload.imageUrl] : []),
    ].filter((u) => typeof u === 'string' && u.trim() && !u.includes('placehold.co'));

    if (hasRawFileImages(payload)) {
      const rawFiles = payload.images.filter(
        (f) => typeof File !== 'undefined' && f instanceof File
      );
      const uploaded = await imageApi.uploadMany(rawFiles);
      existingUrls = [...existingUrls, ...uploaded];
    }

    let finalUrls = [...new Set(existingUrls)];

    const jsonPayload = {
      name: payload.name,
      description: payload.description ?? '',
      price: payload.price,
      stockQuantity: payload.stockQuantity,
      sku: payload.sku,
      categoryId: payload.categoryId,
      isActive: payload.isActive ?? true,
      // null means "keep existing images"; [] means "clear all"; a list means "replace"
      imageUrls: finalUrls.length > 0 ? finalUrls.slice(0, 5) : null,
    };

    const result = await apiClient.put(`/api/products/${id}`, jsonPayload);
    return normalizeProduct(result);
  },


  /**
   * Delete product (Admin)
   * DELETE /api/products/{id}
   */
  delete: (id) => apiClient.delete(`/api/products/${id}`),
};

/* =========================================================================
   IMAGES API
   ========================================================================= */
export const imageApi = {
  /**
   * Upload one image file via multipart/form-data.
   * Field name is "files" (plural) to match the .NET backend:
   *   [FromForm] List<IFormFile> files
   * Response shape: ApiResponse<List<ImageUploadResponseDto>> where each item has { imageUrl, publicId }
   */
  upload: (file, onProgress) => {
    const formData = new FormData();
    // ✅ FIXED: was 'file' (singular) — backend binds to 'files' (plural)
    formData.append('files', file);

    return apiClient.post('/api/images/upload', formData, {
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percent);
        }
      },
    });
  },

  /**
   * Upload multiple images in a SINGLE batched multipart request.
   * All files are appended under the same "files" field — ASP.NET Core
   * automatically binds repeated form keys into List<IFormFile>.
   * Returns a flat string[] of the resulting image URLs (Cloudinary or local).
   */
  uploadMany: async (files = [], onProgress) => {
    if (!files.length) return [];

    const formData = new FormData();
    files.forEach((file) => {
      // ✅ FIXED: all files under 'files' key in one single request
      formData.append('files', file);
    });

    const results = await apiClient.post('/api/images/upload', formData, {
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percent);
        }
      },
    });

    // Backend returns List<ImageUploadResponseDto> = [{ imageUrl, publicId }, ...]
    if (Array.isArray(results)) {
      return results.map((r) => r?.imageUrl || r?.url || r?.data?.imageUrl).filter(Boolean);
    }
    // Single-image fallback (shouldn't happen with the batched endpoint)
    if (results?.imageUrl) return [results.imageUrl];
    return [];
  },
};

/* =========================================================================
   CART API
   ========================================================================= */
export const cartApi = {
  getCart: () => apiClient.get('/api/cart'),
  addItem: (payload) => apiClient.post('/api/cart/items', payload),
  updateItem: (cartItemId, payload) =>
    apiClient.put(`/api/cart/items/${cartItemId}`, payload),
  removeItem: (cartItemId) => apiClient.delete(`/api/cart/items/${cartItemId}`),
  clearCart: () => apiClient.delete('/api/cart'),
};

/* =========================================================================
   ORDERS API
   ========================================================================= */
export const orderApi = {
  checkout: (payload) => apiClient.post('/api/orders/checkout', payload),
  getMyOrders: () => apiClient.get('/api/orders/my'),
  getById: (id) => apiClient.get(`/api/orders/${id}`),
  getAllOrders: () => apiClient.get('/api/orders'),
  updateStatus: (id, payload) =>
    apiClient.put(`/api/orders/${id}/status`, payload),
  delete: (id) => apiClient.delete(`/api/orders/${id}`),
};

/* =========================================================================
   PAYMENTS API
   ========================================================================= */
export const paymentApi = {
  process: (payload) => apiClient.post('/api/payments/process', payload),
};

/* =========================================================================
   USERS API
   ========================================================================= */
/**
 * Standardized on lowercase `/api/users` to match the convention used by
 * categoryApi (`/api/categories`) and productApi (`/api/products`).
 *
 * NOTE: There is a second, separate user API (`adminUsersApi`) defined in
 * the admin service file, pointed at the same resource but with its own
 * `normalizeUser` shape. Having two client definitions for one resource is
 * a maintenance hazard — different pages could end up trusting different
 * field names. Recommend consolidating to a single source of truth; keeping
 * both here only until that admin-side refactor happens.
 */
export const userApi = {
  /**
   * Get all users (Admin)
   * GET /api/users
   */
  getAll: () => apiClient.get('/api/users'),

  /**
   * Get user by ID (Admin)
   * GET /api/users/{id}
   */
  getById: (id) => apiClient.get(`/api/users/${id}`),

  /**
   * Create a new user
   * POST /api/users
   * Expected: { fullName, email, password }
   */
  create: (payload) => apiClient.post('/api/users', payload),

  /**
   * Update user (Admin)
   * PUT /api/users/{id}
   * Expected: { fullName, email, role }
   */
  update: (id, payload) => apiClient.put(`/api/users/${id}`, payload),

  /**
   * Delete user (Admin)
   * DELETE /api/users/{id}
   */
  delete: (id) => apiClient.delete(`/api/users/${id}`),
};