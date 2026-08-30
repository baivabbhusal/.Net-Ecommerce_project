'use client';

import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cartApi, productApi } from '@/services/api';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [guestItems, setGuestItems] = useState([]);

  // Fetch all products lookup map to enrich cart items if backend returns empty names/imageUrls
  const { data: allProductsData } = useQuery({
    queryKey: ['all-products-lookup'],
    queryFn: async () => {
      try {
        const res = await productApi.getAll({ pageSize: 100 });
        return Array.isArray(res) ? res : res?.items || [];
      } catch {
        return [];
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });

  const productsMap = useMemo(() => {
    const map = {};
    if (Array.isArray(allProductsData)) {
      allProductsData.forEach((p) => {
        if (p?.id) map[p.id] = p;
      });
    }
    return map;
  }, [allProductsData]);

  // Load guest cart from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('guestCart');
        if (stored) {
          setGuestItems(JSON.parse(stored));
        }
      } catch (e) {
        console.error('Failed to parse guestCart from localStorage:', e);
      }
    }
  }, []);

  // Helper to persist guest items
  const saveGuestItems = (newItems) => {
    setGuestItems(newItems);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('guestCart', JSON.stringify(newItems));
      } catch (e) {
        console.error('Failed to save guestCart to localStorage:', e);
      }
    }
  };

  // Sync guest cart to backend when user becomes authenticated
  useEffect(() => {
    if (isAuthenticated && guestItems.length > 0) {
      const syncGuestCart = async () => {
        try {
          for (const item of guestItems) {
            const pId = item.productId || item.product?.id || item.id;
            if (pId) {
              await cartApi.addItem({
                productId: Number(pId),
                quantity: Number(item.quantity || 1),
              });
            }
          }
          toast.success('Guest cart merged into your account!');
        } catch (err) {
          console.error('Failed to sync guest cart to backend:', err);
        } finally {
          setGuestItems([]);
          if (typeof window !== 'undefined') {
            localStorage.removeItem('guestCart');
          }
          queryClient.invalidateQueries({ queryKey: ['cart'] });
        }
      };
      syncGuestCart();
    }
  }, [isAuthenticated, guestItems, queryClient]);

  // Fetch Cart from Backend with React Query (when authenticated)
  const {
    data: rawCart,
    isLoading: isCartLoading,
    refetch: refetchCart,
  } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      if (!isAuthenticated) return { items: [], totalAmount: 0 };
      try {
        const res = await cartApi.getCart();
        return res || { items: [], totalAmount: 0 };
      } catch (err) {
        return { items: [], totalAmount: 0 };
      }
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60, // 1 minute
  });

  // Extract and normalize active items with product information
  const items = useMemo(() => {
    let rawItems = [];
    if (!isAuthenticated) {
      rawItems = guestItems;
    } else if (rawCart) {
      if (Array.isArray(rawCart)) rawItems = rawCart;
      else if (Array.isArray(rawCart.items)) rawItems = rawCart.items;
    }

    return rawItems.map((item) => {
      const pId = item.productId || item.product?.id || item.id;
      const refProduct = productsMap[pId] || {};

      const name =
        item.product?.name ||
        (item.productName && item.productName.trim() !== '' ? item.productName : null) ||
        item.name ||
        refProduct.name ||
        `Product #${pId}`;

      const imageUrl =
        item.product?.imageUrl ||
        item.productImageUrl ||
        item.imageUrl ||
        refProduct.imageUrl ||
        '';

      const price =
        item.unitPrice ||
        item.price ||
        item.product?.price ||
        refProduct.price ||
        0;

      const sku = item.product?.sku || item.sku || refProduct.sku || '';

      return {
        ...item,
        productId: pId,
        unitPrice: Number(price),
        product: {
          id: pId,
          name,
          price: Number(price),
          imageUrl,
          sku,
          ...(item.product || {}),
        },
      };
    });
  }, [isAuthenticated, guestItems, rawCart, productsMap]);

  // Compute totals
  const totalCount = useMemo(() => {
    return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  }, [items]);

  const totalAmount = useMemo(() => {
    if (isAuthenticated && rawCart?.totalAmount !== undefined && rawCart?.totalAmount !== null && Number(rawCart.totalAmount) > 0) {
      return Number(rawCart.totalAmount);
    }
    return items.reduce((sum, item) => {
      const price = item.unitPrice || item.product?.price || item.price || 0;
      return sum + Number(price) * (Number(item.quantity) || 0);
    }, 0);
  }, [isAuthenticated, items, rawCart]);

  // Add Item Mutation (Backend)
  const addToCartMutation = useMutation({
    mutationFn: async ({ productId, quantity = 1, product = null }) => {
      return await cartApi.addItem({
        productId: Number(productId),
        quantity: Number(quantity),
      });
    },
    onMutate: async (newItem) => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previousCart = queryClient.getQueryData(['cart']);

      queryClient.setQueryData(['cart'], (old) => {
        const oldItems = Array.isArray(old) ? old : old?.items || [];
        const existingIndex = oldItems.findIndex(
          (i) => (i.productId || i.product?.id) === newItem.productId
        );

        let newItems;
        if (existingIndex > -1) {
          newItems = [...oldItems];
          newItems[existingIndex] = {
            ...newItems[existingIndex],
            quantity: newItems[existingIndex].quantity + newItem.quantity,
          };
        } else {
          newItems = [
            ...oldItems,
            {
              id: Date.now(),
              productId: newItem.productId,
              product: newItem.product || { name: 'Item', price: 0 },
              quantity: newItem.quantity,
              unitPrice: newItem.product?.price || 0,
            },
          ];
        }

        return Array.isArray(old) ? newItems : { ...old, items: newItems };
      });

      return { previousCart };
    },
    onError: (err, newItem, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(['cart'], context.previousCart);
      }
      toast.error(err?.message || 'Failed to add item to cart');
    },
    onSuccess: () => {
      toast.success('Added to cart!');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  // Update Quantity Mutation (Backend)
  const updateQuantityMutation = useMutation({
    mutationFn: async ({ cartItemId, quantity }) => {
      return await cartApi.updateItem(cartItemId, {
        quantity: Number(quantity),
      });
    },
    onMutate: async ({ cartItemId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previousCart = queryClient.getQueryData(['cart']);

      queryClient.setQueryData(['cart'], (old) => {
        const oldItems = Array.isArray(old) ? old : old?.items || [];
        const newItems = oldItems.map((item) =>
          item.id === cartItemId ? { ...item, quantity } : item
        );
        return Array.isArray(old) ? newItems : { ...old, items: newItems };
      });

      return { previousCart };
    },
    onError: (err, vars, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(['cart'], context.previousCart);
      }
      toast.error(err?.message || 'Failed to update quantity');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  // Remove Item Mutation (Backend)
  const removeItemMutation = useMutation({
    mutationFn: async (cartItemId) => {
      return await cartApi.removeItem(cartItemId);
    },
    onMutate: async (cartItemId) => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previousCart = queryClient.getQueryData(['cart']);

      queryClient.setQueryData(['cart'], (old) => {
        const oldItems = Array.isArray(old) ? old : old?.items || [];
        const newItems = oldItems.filter((item) => item.id !== cartItemId);
        return Array.isArray(old) ? newItems : { ...old, items: newItems };
      });

      return { previousCart };
    },
    onError: (err, vars, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(['cart'], context.previousCart);
      }
      toast.error(err?.message || 'Failed to remove item');
    },
    onSuccess: () => {
      toast.success('Item removed from cart');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  // Clear Cart Mutation (Backend)
  const clearCartMutation = useMutation({
    mutationFn: async () => {
      return await cartApi.clearCart();
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previousCart = queryClient.getQueryData(['cart']);
      queryClient.setQueryData(['cart'], { items: [], totalAmount: 0 });
      return { previousCart };
    },
    onError: (err, vars, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(['cart'], context.previousCart);
      }
      toast.error(err?.message || 'Failed to clear cart');
    },
    onSuccess: () => {
      toast.success('Cart cleared');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  // Main Cart Action Wrappers
  const addToCart = async (productId, quantity = 1, product = null) => {
    if (!isAuthenticated) {
      const pId = Number(productId);
      const qty = Number(quantity);
      const refProduct = product || productsMap[pId] || {};

      const existingIdx = guestItems.findIndex(
        (i) => (i.productId || i.product?.id) === pId
      );

      let updated;
      if (existingIdx > -1) {
        updated = [...guestItems];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + qty,
        };
      } else {
        updated = [
          ...guestItems,
          {
            id: `guest_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            productId: pId,
            product: {
              id: pId,
              name: refProduct.name || 'Product',
              price: refProduct.price || 0,
              imageUrl: refProduct.imageUrl || '',
              sku: refProduct.sku || '',
            },
            quantity: qty,
            unitPrice: refProduct.price || 0,
          },
        ];
      }
      saveGuestItems(updated);
      toast.success('Added to cart!');
      return;
    }

    return await addToCartMutation.mutateAsync({ productId, quantity, product });
  };

  const updateQuantity = async (cartItemId, quantity) => {
    if (!isAuthenticated) {
      const qty = Number(quantity);
      const updated = guestItems.map((item) =>
        item.id === cartItemId ? { ...item, quantity: qty } : item
      );
      saveGuestItems(updated);
      return;
    }

    return await updateQuantityMutation.mutateAsync({ cartItemId, quantity });
  };

  const removeFromCart = async (cartItemId) => {
    if (!isAuthenticated) {
      const updated = guestItems.filter((item) => item.id !== cartItemId);
      saveGuestItems(updated);
      toast.success('Item removed from cart');
      return;
    }

    return await removeItemMutation.mutateAsync(cartItemId);
  };

  const clearCart = async () => {
    if (!isAuthenticated) {
      saveGuestItems([]);
      toast.success('Cart cleared');
      return;
    }

    return await clearCartMutation.mutateAsync();
  };

  const value = {
    cart: rawCart,
    items,
    totalCount,
    totalAmount,
    isLoading: isAuthenticated ? isCartLoading : false,
    refetchCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    isAdding: addToCartMutation.isPending,
    isUpdating: updateQuantityMutation.isPending,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
