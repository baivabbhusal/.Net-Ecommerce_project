'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminUsersApi } from '@/services/adminApi';
import { formatDate } from '@/utils/formatters';
import UserFormModal from '@/components/admin/UserFormModal';
import UserDetailsModal from '@/components/admin/UserDetailsModal';
import Modal from '@/components/common/Modal';
import Pagination from '@/components/common/Pagination';
import { TableRowSkeleton } from '@/components/common/Skeleton';
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Search,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  UserX,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

function UsersContent() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  // ✅ SAFEGUARD: Added optional chaining to prevent null reference errors
  const [searchTerm, setSearchTerm] = useState(searchParams?.get('search') || '');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [pageNumber, setPageNumber] = useState(1);

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);

  // Fetch Users Query
  const {
    data: usersData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['admin-users', { search: searchTerm, role: roleFilter, status: statusFilter, page: pageNumber }],
    queryFn: () =>
      adminUsersApi.getAll({
        search: searchTerm,
        role: roleFilter,
        status: statusFilter,
        page: pageNumber,
        pageSize: 10,
      }),
  });

  const users = usersData?.items || [];
  const totalCount = usersData?.totalCount || 0;
  const totalPages = usersData?.totalPages || 1;

  // Create User Mutation
  const createMutation = useMutation({
    mutationFn: (data) => adminUsersApi.create(data),
    onSuccess: () => {
      toast.success('New user account created successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsFormOpen(false);
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to create user');
    },
  });

  // Update User Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => adminUsersApi.update(id, data),
    onSuccess: () => {
      toast.success('User details updated successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsFormOpen(false);
      setEditingUser(null);
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to update user');
    },
  });

  // Delete User Mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => adminUsersApi.delete(id),
    onSuccess: () => {
      toast.success('User account deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setDeletingUser(null);
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to delete user');
    },
  });

  // Toggle Status Mutation
  const toggleStatusMutation = useMutation({
    mutationFn: (id) => adminUsersApi.toggleStatus(id),
    onSuccess: (updated) => {
      toast.success(`User status changed to ${updated.status}`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to toggle status');
    },
  });

  const handleOpenCreate = () => {
    setEditingUser(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (u) => {
    setEditingUser(u);
    setIsFormOpen(true);
  };

  const handleFormSubmit = (formData) => {
    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const getStatusBadge = (status) => {
    const s = (status || 'Active').toLowerCase();
    if (s === 'active') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" /> Active
        </span>
      );
    }
    if (s === 'suspended') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          <AlertTriangle className="h-3 w-3" /> Suspended
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        Inactive
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const r = (role || 'Customer');
    if (r === 'admin') {
      return (
        <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
          Admin
        </span>
      );
    }
    if (r === 'manager') {
      return (
        <span className="rounded-lg bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-300">
          Manager
        </span>
      );
    }
    if (r === 'support') {
      return (
        <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-950 dark:text-sky-300">
          Support
        </span>
      );
    }
    return (
      <span className="rounded-lg bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        Customer
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2.5">
            <Users className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
            User Management & Access Control
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Manage customer accounts, assign role permissions, and track active sessions
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          id="admin-create-user-btn"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 active:scale-95 transition"
        >
          <Plus className="h-4 w-4" />
          Add New User
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPageNumber(1);
            }}
            className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 pl-9 pr-4 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPageNumber(1);
            }}
            className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="">All Roles</option>
            <option value="Admin">Administrator</option>
            <option value="Manager">Manager</option>
            <option value="Support">Support</option>
            <option value="Customer">Customer</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPageNumber(1);
            }}
            className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 font-bold text-zinc-600 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3.5">User Identity</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Department</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Joined Date</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
              ) : users.length > 0 ? (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatar || `https://placehold.co/80x80/18181b/ffffff?text=${u.fullName?.[0] || 'U'}`}
                          alt={u.fullName}
                          className="h-10 w-10 shrink-0 rounded-xl object-cover bg-zinc-100 dark:bg-zinc-800"
                        />
                        <div className="truncate max-w-xs">
                          <p className="font-bold text-zinc-900 dark:text-white truncate">
                            {u.fullName}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">{getRoleBadge(u.role)}</td>

                    <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-400">
                      {u.department || 'Consumer'}
                    </td>

                    <td className="px-4 py-3.5">{getStatusBadge(u.status)}</td>

                    <td className="px-4 py-3.5 text-zinc-500 font-mono">
                      {formatDate(u.createdAt)}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingUser(u)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition"
                          title="View Profile Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEdit(u)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 transition"
                          title="Edit User"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleStatusMutation.mutate(u.id)}
                          className={`rounded-lg p-1.5 transition ${
                            u.status === 'Active'
                              ? 'text-zinc-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40'
                              : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                          }`}
                          title={u.status === 'Active' ? 'Suspend User' : 'Reactivate User'}
                        >
                          {u.status === 'Active' ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </button>

                        {u.role !== 'Admin' && (
                          <button
                            type="button"
                            onClick={() => setDeletingUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 transition"
                            title="Delete User Account"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-zinc-400">
                    {isLoading ? 'Loading...' : 'No users matching the search criteria found.'}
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

      {/* Modals */}
      {isFormOpen && (
        <UserFormModal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          onSubmit={handleFormSubmit}
          initialUser={editingUser}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {viewingUser && (
        <UserDetailsModal
          isOpen={!!viewingUser}
          onClose={() => setViewingUser(null)}
          user={viewingUser}
        />
      )}

      {deletingUser && (
        <Modal
          isOpen={!!deletingUser}
          onClose={() => setDeletingUser(null)}
          title="Confirm User Account Deletion"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
              <div className="text-xs">
                <p className="font-bold">Are you sure you want to delete this user account?</p>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                  User: <strong className="text-zinc-900 dark:text-white">{deletingUser.fullName}</strong> ({deletingUser.email})
                </p>
                <p className="mt-2 text-[11px] text-rose-600 dark:text-rose-400">
                  This action is recorded in the system audit logs.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(deletingUser.id)}
                disabled={deleteMutation.isPending}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {deleteMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete Account</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-zinc-500">
          Loading Users Manager...
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}