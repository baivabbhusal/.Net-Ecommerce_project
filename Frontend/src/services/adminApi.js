/**
 * Admin API Service Layer
 * Fully asynchronous with simulated latency and session persistence.
 * Structured so that switching to a real MSSQL backend requires only
 * replacing mock operations with `apiClient` HTTP calls.
 */

import { apiClient } from './api';

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeUser = (user = {}) => {
  const rawRole =
    user.role ||
    user.userRole ||
    user.roleName ||
    user.roles?.[0] ||
    (Array.isArray(user.roleNames) ? user.roleNames[0] : null) ||
    (user.isAdmin ? 'Admin' : null) ||
    'Customer';

  const fullName =
    user.fullName ||
    user.name ||
    user.full_name ||
    [user.firstName, user.lastName].filter(Boolean).join(' ') ||
    'User';

  const status =
    user.status ||
    (typeof user.isActive === 'boolean' ? (user.isActive ? 'Active' : 'Suspended') : 'Active');

  return {
    id: user.id ?? user.userId ?? user.userID,
    fullName,
    email: user.email || '',
    role: rawRole,
    status,
    avatar: user.avatar || user.imageUrl || user.profileImage || '',
    phone: user.phone || user.phoneNumber || user.mobile || '',
    department: user.department || 'Consumer',
    createdAt: user.createdAt || user.created_at || new Date().toISOString(),
    lastLogin: user.lastLogin || user.last_login || null,
    ordersCount: user.ordersCount ?? user.orderCount ?? 0,
    totalSpent: user.totalSpent ?? user.totalSpent ?? 0,
  };
};

/* =========================================================================
   USERS API
   ========================================================================= */
/* =========================================================================
USERS API
========================================================================= */
export const adminUsersApi = {
  getAll: async ({ search = '', role = '', status = '', page = 1, pageSize = 10 } = {}) => {
    await delay(200);
    
    // ✅ FIX: Pass parameters to the backend so it can filter and paginate properly
    const response = await apiClient.get('/api/users', {
      params: { search, role, status, page, pageSize }
    });

    // ✅ FIX: If the backend already handles pagination, use its response directly
    if (response && typeof response === 'object' && 'items' in response && 'totalCount' in response) {
      return {
        ...response,
        items: response.items.map(normalizeUser),
      };
    }

    // Fallback: Client-side filtering (if backend returns a flat array of all users)
    const rawItems =
      Array.isArray(response)
        ? response
        : Array.isArray(response?.items)
          ? response.items
          : Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response?.value)
              ? response.value
              : Array.isArray(response?.results)
                ? response.results
                : [];

    let list = rawItems.map(normalizeUser);

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (u) =>
          (u.fullName || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.phone || '').toLowerCase().includes(q)
      );
    }
    if (role) {
      list = list.filter((u) => (u.role || 'Customer').toLowerCase() === role.toLowerCase());
    }
    if (status) {
      list = list.filter((u) => (u.status || 'Active').toLowerCase() === status.toLowerCase());
    }

    const totalCount = list.length;
    const totalPages = Math.ceil(totalCount / pageSize) || 1;
    const safePage = Math.min(Math.max(page, 1), totalPages);
    const startIndex = (safePage - 1) * pageSize;
    const items = list.slice(startIndex, startIndex + pageSize);

    return {
      items,
      totalCount,
      totalPages,
      page: safePage,
      pageSize,
    };
  },
  // ... (keep getById, create, update, delete, toggleStatus as they are)

  getById: async (id) => {
    await delay(150);
    const response = await apiClient.get(`/api/users/${id}`);
    return normalizeUser(Array.isArray(response) ? response[0] : response);
  },

  create: async (userData) => {
    await delay(250);
    const payload = {
      fullName: userData.fullName || userData.name || '',
      email: userData.email || '',
      phone: userData.phone || userData.phoneNumber || '',
      role: userData.role || 'Customer',
      status: userData.status || 'Active',
      department: userData.department || 'Consumer',
      ...(userData.password ? { password: userData.password } : {}),
    };

    const response = await apiClient.post('/api/users', payload);
    return normalizeUser(response);
  },

  update: async (id, updateData) => {
    await delay(250);
    const payload = {
      fullName: updateData.fullName || updateData.name || undefined,
      email: updateData.email || undefined,
      phone: updateData.phone || updateData.phoneNumber || undefined,
      role: updateData.role || undefined,
      status: updateData.status || undefined,
      department: updateData.department || undefined,
    };

    const response = await apiClient.put(`/api/users/${id}`, payload);
    return normalizeUser(response);
  },

  delete: async (id) => {
    await delay(200);
    await apiClient.delete(`/api/users/${id}`);
    return { success: true, message: `User #${id} deleted successfully` };
  },

  toggleStatus: async (id) => {
    await delay(200);
    const current = await apiClient.get(`/api/users/${id}`);
    const currentUser = normalizeUser(current);
    const nextStatus = currentUser.status === 'Active' ? 'Suspended' : 'Active';
    const response = await apiClient.put(`/api/users/${id}`, {
      ...currentUser,
      status: nextStatus,
    });
    return normalizeUser(response);
  },
};

/* =========================================================================
   REPORTS & ANALYTICS API
   ========================================================================= */
export const adminReportsApi = {
  getSummary: async (period = '30d') => {
    await delay(250);
    return {
      period,
      totalRevenue: 589450.0,
      revenueGrowth: 14.8,
      totalOrders: 1420,
      ordersGrowth: 8.2,
      activeUsers: 840,
      usersGrowth: 12.5,
      conversionRate: 3.42,
      conversionGrowth: 0.6,
      averageOrderValue: 415.1,
      revenueTrend: mockRevenueTrend,
      categoryBreakdown: mockCategoryBreakdown,
    };
  },

  exportCsv: async () => {
    await delay(300);
    const headers = ['Month', 'Revenue (Rs.)', 'Total Orders', 'New Customers'];
    const rows = mockRevenueTrend.map((r) => [r.month, r.revenue, r.orders, r.customers]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    return csvContent;
  },
};

/* =========================================================================
   AUDIT LOGS API
   ========================================================================= */
export const adminAuditLogsApi = {
  getAll: async ({ search = '', severity = '', page = 1, pageSize = 15 } = {}) => {
    await delay(200);
    let list = [...memoryLogs];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (l) =>
          l.actor.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.entity.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q) ||
          l.ipAddress.includes(q)
      );
    }

    if (severity) {
      list = list.filter((l) => l.severity.toLowerCase() === severity.toLowerCase());
    }

    const totalCount = list.length;
    const totalPages = Math.ceil(totalCount / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const items = list.slice(startIndex, startIndex + pageSize);

    return { items, totalCount, totalPages, page, pageSize };
  },

  createLog: (logData) => {
    const newLog = {
      id: `LOG-${1050 + memoryLogs.length}`,
      timestamp: new Date().toISOString(),
      actor: 'admin@ecommerce.com',
      ipAddress: '192.168.1.104',
      ...logData,
    };
    memoryLogs.unshift(newLog);
    return newLog;
  },

  exportCsv: async () => {
    await delay(300);
    const headers = ['Log ID', 'Timestamp', 'Actor', 'Action', 'Entity', 'Details', 'IP Address', 'Severity'];
    const rows = memoryLogs.map((l) => [
      l.id,
      l.timestamp,
      l.actor,
      l.action,
      `"${l.entity.replace(/"/g, '""')}"`,
      `"${l.details.replace(/"/g, '""')}"`,
      l.ipAddress,
      l.severity,
    ]);
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  },
};

/* =========================================================================
   NOTIFICATIONS API
   ========================================================================= */
export const adminNotificationsApi = {
  getAll: async () => {
    await delay(150);
    return [...memoryNotifications];
  },

  markAllAsRead: async () => {
    await delay(100);
    memoryNotifications = memoryNotifications.map((n) => ({ ...n, unread: false }));
    return memoryNotifications;
  },

  clearAll: async () => {
    await delay(100);
    memoryNotifications = [];
    return [];
  },
};

/* =========================================================================
   SETTINGS API (MSSQL & Store Configuration)
   ========================================================================= */
export const adminSettingsApi = {
  get: async () => {
    await delay(200);
    return { ...memorySettings };
  },

  update: async (newSettings) => {
    await delay(350);
    memorySettings = { ...memorySettings, ...newSettings };
    adminAuditLogsApi.createLog({
      action: 'SETTINGS_MODIFIED',
      entity: 'SystemConfig',
      details: 'Updated global store & backend configuration parameters',
      severity: 'Info',
    });
    return memorySettings;
  },

  testMssqlConnection: async (config) => {
    await delay(700);
    // Simulates validating MSSQL connection string / API health endpoint
    return {
      connected: true,
      latencyMs: 42,
      serverVersion: 'Microsoft SQL Server 2022 (RTM) - Express Edition',
      database: config.database || 'DanfeEcommerceDB',
      message: 'MSSQL database connection verified successfully via .NET 10 API',
      timestamp: new Date().toISOString(),
    };
  },
};
