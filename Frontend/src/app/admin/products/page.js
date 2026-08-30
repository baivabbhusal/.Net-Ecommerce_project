'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productApi, categoryApi } from '@/services/api';
import { generateSku } from '@/utils/skuGenerator';
import { formatCurrency } from '@/utils/formatters';
import Modal from '@/components/common/Modal';
import ImageUpload from '@/components/common/ImageUpload';
import { TableRowSkeleton } from '@/components/common/Skeleton';
import Pagination from '@/components/common/Pagination';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  Search,
  Sparkles,
  Loader2,
  AlertTriangle,
  AlertCircle,
  FolderPlus,
  ExternalLink,
  PlusCircle,
  TrendingUp,
  Layers,
  ArrowUpDown,
  Filter,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminProductsPage() {
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // all, in_stock, out_of_stock, low_stock
  const [pageNumber, setPageNumber] = useState(1);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [submitError, setSubmitError] = useState('');

  // Form State for Create/Edit Product
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stockQuantity: '25',
    sku: '',
    imageUrl: '',
    imageUrls: [],
    images: [],
    categoryId: '',
  });

  // Fetch Categories
  const { data: categories = [], isLoading: isCategoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await categoryApi.getAll();
      return Array.isArray(res) ? res : res?.items || res?.data || [];
    },
  });

  // Fetch Products
  const {
    data: productsData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: [
      'admin-products',
      { searchTerm, categoryId: selectedCategoryFilter, pageNumber },
    ],
    queryFn: () =>
      productApi.getAll({
        searchTerm: searchTerm || undefined,
        categoryId: selectedCategoryFilter || undefined,
        pageNumber,
        pageSize: 15,
      }),
  });

  const rawProducts = Array.isArray(productsData)
    ? productsData
    : productsData?.items || productsData?.data || [];

  // Filter products by stock status in memory if backend doesn't filter
  const products = useMemo(() => {
    if (!Array.isArray(rawProducts)) return [];
    return rawProducts.filter((p) => {
      if (stockFilter === 'out_of_stock') return p.stockQuantity <= 0;
      if (stockFilter === 'low_stock')
        return p.stockQuantity > 0 && p.stockQuantity <= 10;
      if (stockFilter === 'in_stock') return p.stockQuantity > 0;
      return true;
    });
  }, [rawProducts, stockFilter]);

  const totalCount = productsData?.totalCount || rawProducts.length;
  const totalPages =
    productsData?.totalPages || Math.ceil(totalCount / 15) || 1;

  // Stats Calculations
  const stats = useMemo(() => {
    const total = rawProducts.length;
    const inStock = rawProducts.filter((p) => p.stockQuantity > 0).length;
    const outOfStock = rawProducts.filter((p) => p.stockQuantity <= 0).length;
    const lowStock = rawProducts.filter(
      (p) => p.stockQuantity > 0 && p.stockQuantity <= 10
    ).length;
    return { total, inStock, outOfStock, lowStock, totalCats: categories.length };
  }, [rawProducts, categories]);

  // Create Product Mutation
  const createMutation = useMutation({
    mutationFn: (data) => productApi.create(data),
    onSuccess: () => {
      toast.success('Product created successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['featured-products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      closeFormModal();
    },
    onError: (err) => {
      console.error('[Create Product Error]:', err);
      const msg = err?.message || 'Failed to create product';
      setSubmitError(msg);
      toast.error(msg);
    },
  });

  // Update Product Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => productApi.update(id, data),
    onSuccess: () => {
      toast.success('Product updated successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['featured-products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      closeFormModal();
    },
    onError: (err) => {
      console.error('[Update Product Error]:', err);
      const msg = err?.message || 'Failed to update product';
      setSubmitError(msg);
      toast.error(msg);
    },
  });

  // Delete Product Mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => productApi.delete(id),
    onSuccess: () => {
      toast.success('Product deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['featured-products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setDeletingProduct(null);
    },
    onError: (err) => {
      console.error('[Delete Product Error]:', err);
      if (err?.status === 401 || err?.status === 403) {
        toast.error('Unauthorized: Admin credentials expired or required. Please re-authenticate.');
      } else {
        toast.error(err?.message || 'Failed to delete product');
      }
      setDeletingProduct(null);
    },
  });

  // Quick Category Create Mutation
  const createCategoryMutation = useMutation({
    mutationFn: (name) =>
      categoryApi.create({
        name: name.trim(),
        description: 'Created from product manager',
        imageUrl: null,
      }),
    onSuccess: (newCat) => {
      toast.success('Category created successfully');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setIsCategoryModalOpen(false);
      setNewCategoryName('');
      if (newCat?.id) {
        setFormData((prev) => ({ ...prev, categoryId: newCat.id.toString() }));
      }
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to create category');
    },
  });

  // Quick Stock Adjust Mutation
  const quickStockMutation = useMutation({
    mutationFn: async ({ product, delta }) => {
      const newStock = Math.max(0, (product.stockQuantity || 0) + delta);
      const payload = {
        id: Number(product.id),
        name: product.name,
        description: product.description || '',
        price: product.price,
        stockQuantity: newStock,
        sku: product.sku || '',
        imageUrl: product.imageUrl || 'https://placehold.co/600x400/18181b/ffffff?text=Product',
        categoryId: Number(product.categoryId || product.category?.id || categories[0]?.id || 1),
      };
      return productApi.update(product.id, payload);
    },
    onSuccess: () => {
      toast.success('Stock quantity updated');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to adjust stock');
    },
  });

  const openCreateModal = () => {
    setEditingProduct(null);
    setSubmitError('');
    const firstCat = categories[0];
    const initialSku = generateSku('Product', firstCat?.name || '');
    setFormData({
      name: '',
      description: '',
      price: '',
      stockQuantity: '25',
      sku: initialSku,
      imageUrl: '',
      imageUrls: [],
      images: [],
      categoryId: firstCat?.id ? firstCat.id.toString() : '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setSubmitError('');

    // product.imageUrls is a flat string[] returned by the normalized API
    // Fall back to deriving from product.images[] if imageUrls isn't present
    const productImageUrls =
      Array.isArray(product.imageUrls) && product.imageUrls.length
        ? product.imageUrls
        : Array.isArray(product.images) && product.images.length
          ? product.images.map((img) =>
              typeof img === 'string' ? img : img?.imageUrl
            ).filter(Boolean)
          : product.imageUrl
            ? [product.imageUrl]
            : [];

    setFormData({
      name: product.name || '',
      description: product.description || '',
      price: product.price?.toString() || '',
      stockQuantity: product.stockQuantity?.toString() || '',
      sku: product.sku || '',
      imageUrl: productImageUrls[0] || '',
      imageUrls: productImageUrls,
      images: [],
      categoryId:
        product.categoryId?.toString() ||
        product.category?.id?.toString() ||
        (categories[0]?.id ? categories[0].id.toString() : ''),
    });
    setIsModalOpen(true);
  };

  const closeFormModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setSubmitError('');
  };

  const handleGenerateSku = () => {
    const selectedCat = categories.find(
      (c) => c.id.toString() === formData.categoryId
    );
    const newSku = generateSku(formData.name || 'Product', selectedCat?.name);
    setFormData((prev) => ({ ...prev, sku: newSku }));
    toast.success(`Generated SKU: ${newSku}`);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!formData.name.trim()) {
      setSubmitError('Product name is required');
      return;
    }

    if (!formData.categoryId) {
      setSubmitError('Please select or create a valid category');
      return;
    }

    const priceNum = parseFloat(formData.price);
    if (isNaN(priceNum) || priceNum < 0) {
      setSubmitError('Please enter a valid price (greater than or equal to 0)');
      return;
    }

    const stockNum = parseInt(formData.stockQuantity, 10);
    if (isNaN(stockNum) || stockNum < 0) {
      setSubmitError('Please enter a valid stock quantity');
      return;
    }

    // Separate raw File objects (to be uploaded) from already-uploaded URL strings
    const rawFiles = (formData.images || []).filter((item) => item instanceof File);
    const existingUrls = (formData.imageUrls || [])
      .filter((item) => typeof item === 'string' && item.trim() && !item.includes('placehold.co'))
      .map((item) => item.trim());

    const fallbackPlaceholder = `https://placehold.co/600x400/18181b/ffffff?text=${encodeURIComponent(
      formData.name.trim()
    )}`;

    // If there are neither uploaded URLs nor new files to upload, only then use placeholder
    const finalImageUrls =
      existingUrls.length > 0 || rawFiles.length > 0
        ? existingUrls
        : [fallbackPlaceholder];

    const payload = {
      name: formData.name.trim(),
      description: formData.description?.trim() || '',
      price: priceNum,
      stockQuantity: stockNum,
      sku: formData.sku?.trim() || generateSku(formData.name),
      imageUrl: finalImageUrls[0] || '',
      imageUrls: finalImageUrls,
      images: rawFiles,
      categoryId: parseInt(formData.categoryId, 10),
      isActive: true,
    };


    if (editingProduct) {
      updateMutation.mutate({
        id: Number(editingProduct.id),
        data: { ...payload, id: Number(editingProduct.id) },
      });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2.5">
            <Package className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
            Product Management & Inventory
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Create, edit, adjust stock, manage SKUs, and upload product media
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 transition"
          >
            <FolderPlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            + Category
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            id="admin-create-product-btn"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 active:scale-95 transition"
          >
            <Plus className="h-4 w-4" />
            Add New Product
          </button>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
            Total Catalog
          </p>
          <p className="text-2xl font-black text-zinc-900 dark:text-white font-mono mt-1">
            {stats.total}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
          <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            In Stock
          </p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
            {stats.inStock}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
          <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
            Out of Stock
          </p>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono mt-1">
            {stats.outOfStock}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
          <p className="text-[11px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
            Categories
          </p>
          <p className="text-2xl font-black text-violet-600 dark:text-violet-400 font-mono mt-1">
            {stats.totalCats}
          </p>
        </div>
      </div>

      {/* Warning banner if no categories exist */}
      {!isCategoriesLoading && categories.length === 0 && (
        <div className="flex items-center justify-between rounded-2xl bg-amber-50 p-4 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-900 text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
            <div className="text-xs">
              <p className="font-bold">No Categories Found in Database</p>
              <p className="text-amber-700 dark:text-amber-300 mt-0.5">
                The .NET backend requires every product to belong to a Category ID. Click below to add one instantly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-500 shrink-0 shadow-xs"
          >
            <FolderPlus className="h-4 w-4" />
            Quick Add Category
          </button>
        </div>
      )}

      {/* Search & Multi-Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder="Search by title, SKU..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPageNumber(1);
            }}
            className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 pl-9 pr-4 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={selectedCategoryFilter}
            onChange={(e) => {
              setSelectedCategoryFilter(e.target.value);
              setPageNumber(1);
            }}
            className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Stock Filter */}
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="all">All Inventory</option>
            <option value="in_stock">In Stock Only</option>
            <option value="low_stock">Low Stock (≤ 10)</option>
            <option value="out_of_stock">Out of Stock (0)</option>
          </select>
        </div>
      </div>

      {/* Admin Action-Driven Products Table */}
      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 font-bold text-zinc-600 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3.5">Product & SKU</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Inventory Stock</th>
                <th className="px-4 py-3.5">Quick Stock Adjust</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRowSkeleton key={i} cols={6} />
                ))
              ) : products.length > 0 ? (
                products.map((p) => {
                  const fallbackImg = `https://placehold.co/80x80/18181b/ffffff?text=${encodeURIComponent(
                    p.name || 'P'
                  )}`;
                  const isLow = p.stockQuantity > 0 && p.stockQuantity <= 10;
                  const isOut = p.stockQuantity <= 0;

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition"
                    >
                      {/* Product details */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl || fallbackImg}
                            alt={p.name}
                            className="h-11 w-11 shrink-0 rounded-xl object-cover bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/60 dark:border-zinc-700"
                          />
                          <div className="truncate max-w-xs">
                            <p className="font-bold text-zinc-900 dark:text-white truncate">
                              {p.name}
                            </p>
                            <p className="text-[10px] font-mono text-zinc-400 uppercase">
                              SKU: {p.sku || 'N/A'} &bull; ID: {p.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3.5">
                        <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {p.category?.name || 'Uncategorized'}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="px-4 py-3.5 font-bold font-mono text-zinc-900 dark:text-white">
                        {formatCurrency(p.price)}
                      </td>

                      {/* Stock badge */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold inline-flex items-center gap-1 ${
                            isOut
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : isLow
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {isOut
                            ? 'Out of Stock (0)'
                            : isLow
                            ? `Low Stock (${p.stockQuantity})`
                            : `${p.stockQuantity} in stock`}
                        </span>
                      </td>

                      {/* Quick inline stock adjustment */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={p.stockQuantity <= 0 || quickStockMutation.isPending}
                            onClick={() => quickStockMutation.mutate({ product: p, delta: -1 })}
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-bold text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 disabled:opacity-30"
                            title="Decrease 1 unit"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            disabled={quickStockMutation.isPending}
                            onClick={() => quickStockMutation.mutate({ product: p, delta: 10 })}
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-bold text-emerald-600 hover:bg-emerald-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-emerald-400"
                            title="Add 10 units"
                          >
                            +10
                          </button>
                        </div>
                      </td>

                      {/* Action buttons */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/products/${p.id}`}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition"
                            title="View in Customer Store"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 transition"
                            title="Edit Product"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingProduct(p)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 transition"
                            title="Delete Product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                        <Package className="h-7 w-7" />
                      </div>
                      <h3 className="font-bold text-base text-zinc-900 dark:text-white">
                        No Products Found
                      </h3>
                      <p className="text-xs text-zinc-500 max-w-sm">
                        Create your first product or try clearing your search filters.
                      </p>
                      <button
                        type="button"
                        onClick={openCreateModal}
                        id="admin-empty-create-btn"
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 active:scale-95 transition"
                      >
                        <Plus className="h-4 w-4" />
                        Add New Product
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-zinc-100 dark:border-zinc-800">
          <Pagination
            currentPage={pageNumber}
            totalPages={totalPages}
            onPageChange={(p) => setPageNumber(p)}
          />
        </div>
      </div>

      {/* Create / Edit Product Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={closeFormModal}
          title={editingProduct ? `Edit Product #${editingProduct.id}` : 'Create New Product'}
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleFormSubmit} className="space-y-4">
            {submitError && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  id="admin-product-name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g. Phone X"
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Category *
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCategoryModalOpen(true)}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    + New Category
                  </button>
                </div>
                {categories.length > 0 ? (
                  <select
                    required
                    id="admin-product-category"
                    value={formData.categoryId}
                    onChange={(e) =>
                      setFormData({ ...formData, categoryId: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (ID: {c.id})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200 flex items-center justify-between">
                    <span>No categories yet</span>
                    <button
                      type="button"
                      onClick={() => setIsCategoryModalOpen(true)}
                      className="font-bold underline text-amber-900 dark:text-white"
                    >
                      Create Now
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* SKU with Auto-Generator */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  SKU (Stock Keeping Unit)
                </label>
                <button
                  type="button"
                  onClick={handleGenerateSku}
                  className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <Sparkles className="h-3 w-3" /> Auto-Generate
                </button>
              </div>
              <input
                type="text"
                id="admin-product-sku"
                value={formData.sku}
                onChange={(e) =>
                  setFormData({ ...formData, sku: e.target.value })
                }
                placeholder="e.g. PHNX-001"
                className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-xs font-mono uppercase text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Price (Rs.) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  id="admin-product-price"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  placeholder="599.99"
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-xs font-mono text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Stock Quantity *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  id="admin-product-stock"
                  value={formData.stockQuantity}
                  onChange={(e) =>
                    setFormData({ ...formData, stockQuantity: e.target.value })
                  }
                  placeholder="50"
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-xs font-mono text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Product specifications and features..."
                className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>

            {/* Image Upload Component */}
            <ImageUpload
              value={[...(formData.images || []), ...(formData.imageUrls || [])]}
              multiple={true}
              onChange={(items) => {
                const nextItems = Array.isArray(items) ? items : items ? [items] : [];
                const nextUrls = nextItems.filter((item) => typeof item === 'string' && item.trim());
                const nextFiles = nextItems.filter((item) => item instanceof File);

                // Replace state with the full list the ImageUpload component sends.
                // ImageUpload always returns the full current array (existing + newly selected)
                // so replacing avoids duplications when removing items.
                setFormData((prev) => ({
                  ...prev,
                  images: nextFiles,
                  imageUrl: nextUrls[0] || '',
                  imageUrls: [...new Set(nextUrls)],
                }));
              }}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={closeFormModal}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                id="admin-save-product-btn"
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-500 disabled:opacity-50"
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Quick Category Modal */}
      {isCategoryModalOpen && (
        <Modal
          isOpen={isCategoryModalOpen}
          onClose={() => setIsCategoryModalOpen(false)}
          title="Create New Category"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newCategoryName.trim()) {
                createCategoryMutation.mutate(newCategoryName.trim());
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Category Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Smartphones, Audio, Laptops"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createCategoryMutation.isPending || !newCategoryName.trim()}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {createCategoryMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Create Category</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {deletingProduct && (
        <Modal
          isOpen={!!deletingProduct}
          onClose={() => setDeletingProduct(null)}
          title="Confirm Delete Product"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
              <div className="text-xs">
                <p className="font-bold">
                  Are you sure you want to permanently delete this product?
                </p>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                  Product:{' '}
                  <strong className="text-zinc-900 dark:text-white">
                    {deletingProduct.name}
                  </strong>{' '}
                  (SKU: {deletingProduct.sku || 'N/A'})
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(Number(deletingProduct.id))}
                disabled={deleteMutation.isPending}
                id="admin-confirm-delete-btn"
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {deleteMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Delete Product</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
