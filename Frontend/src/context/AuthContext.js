'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { authApi, AUTH_UNAUTHORIZED_EVENT } from '@/services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

/**
 * Helper to safely decode JWT payload in browser
 */
function parseJwt(token) {
  try {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * Normalize the user object from GET /api/auth/me and/or JWT claims.
 * Handles ASP.NET Core XML claim schemas as well as plain JSON keys.
 */
function normalizeUser(raw, tokenClaims = null) {
  if (!raw && !tokenClaims) return null;

  // Extract role from raw user or JWT token claims
  const rawRole =
    raw?.role ||
    raw?.userRole ||
    raw?.roleName ||
    raw?.roles ||
    raw?.roleNames ||
    tokenClaims?.role ||
    tokenClaims?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
    tokenClaims?.['roles'];

  let role = 'Customer';
  if (typeof rawRole === 'string') {
    role = rawRole;
  } else if (Array.isArray(rawRole)) {
    role = rawRole.find((r) => String(r).toLowerCase() === 'admin') || rawRole[0] || 'Customer';
  }

  if (raw?.isAdmin === true || raw?.isAdminUser === true) {
    role = 'Admin';
  }

  // Check email fallback
  const email =
    raw?.email ||
    tokenClaims?.email ||
    tokenClaims?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ||
    '';

  if (email.toLowerCase() === 'admin@ecommerce.com') {
    role = 'Admin';
  }

  const fullName =
    raw?.fullName ||
    raw?.name ||
    tokenClaims?.name ||
    tokenClaims?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
    (email.toLowerCase() === 'admin@ecommerce.com' ? 'Admin User' : 'User');

  return {
    ...raw,
    email,
    fullName,
    role,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize auth state from localStorage
  const initAuth = useCallback(async () => {
    try {
      if (typeof window === 'undefined') return;
      const storedToken = localStorage.getItem('token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      setToken(storedToken);
      const claims = parseJwt(storedToken);

      try {
        const userData = await authApi.getMe();
        setUser(normalizeUser(userData, claims));
      } catch (err) {
        // If /api/auth/me fails, fallback to decoded JWT claims if valid
        console.warn('Could not fetch /api/auth/me, using JWT claims fallback:', err?.message);
        if (claims) {
          setUser(normalizeUser(null, claims));
        } else {
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        }
      }
    } catch (err) {
      console.warn('Session expired or invalid:', err?.message);
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initAuth();

    // Listen to 401 events dispatched by API client
    const handleUnauthorized = () => {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
      toast.error('Session expired. Please log in again.');
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname;
        if (currentPath.startsWith('/admin')) {
          window.location.href = `/auth/login?redirect=${encodeURIComponent(currentPath)}`;
        } else {
          window.location.href = '/auth/login';
        }
      }
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [initAuth]);

  /**
   * Login user with email & password
   */
  const login = async (email, password) => {
    try {
      const response = await authApi.login({ email, password });

      // .NET API may return token as:
      //   { token: "eyJ..." }  or  { accessToken: "eyJ..." }  or  "eyJ..." (raw string)
      const receivedToken =
        typeof response === 'string'
          ? response
          : response?.token ||
            response?.accessToken ||
            response?.jwt ||
            response?.data?.token;

      if (!receivedToken) {
        throw new Error('No authentication token received from server');
      }

      localStorage.setItem('token', receivedToken);
      setToken(receivedToken);

      const claims = parseJwt(receivedToken);

      // Attempt to fetch profile immediately
      let normalizedProfile = null;
      try {
        const profile = await authApi.getMe();
        normalizedProfile = normalizeUser(profile, claims);
      } catch (profileErr) {
        console.warn('Could not fetch /api/auth/me on login, falling back to claims/email:', profileErr?.message);
        normalizedProfile = normalizeUser({ email }, claims);
      }

      setUser(normalizedProfile);
      toast.success(`Welcome back, ${normalizedProfile?.fullName || 'Admin'}!`);
      return normalizedProfile;
    } catch (err) {
      const msg = err?.message || 'Login failed';
      toast.error(msg);
      throw err;
    }
  };

  /**
   * Register a new user
   */
  const register = async (fullName, email, password) => {
    try {
      const response = await authApi.register({ fullName, email, password });
      toast.success('Registration successful! You can now log in.');
      return response;
    } catch (err) {
      const msg = err?.message || 'Registration failed';
      toast.error(msg);
      throw err;
    }
  };

  /**
   * Logout user and clear session
   */
  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    toast.success('Logged out successfully');
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  // Robust Admin check across all formats
  const isAdmin =
    user?.role?.toLowerCase() === 'admin' ||
    user?.email?.toLowerCase() === 'admin@ecommerce.com' ||
    (Array.isArray(user?.roles) && user.roles.some((r) => r?.toLowerCase() === 'admin')) ||
    (Array.isArray(user?.role) && user.role.some((r) => r?.toLowerCase() === 'admin'));

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    isAdmin,
    login,
    register,
    logout,
    refreshUser: initAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
