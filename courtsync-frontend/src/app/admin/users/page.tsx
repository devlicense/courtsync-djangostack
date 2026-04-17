'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Shield, ShieldOff, Search, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import type { ApiResponse, User } from '@/types';

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: users, isLoading } = useQuery({
    queryKey: ['adminUsers', searchQuery],
    queryFn: async () => {
      const params = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : '';
      const res = await api.get<ApiResponse<User[]>>(`/admin/users${params}`);
      return res.data.data.users;
    },
  });

  const toggleUserStatus = useMutation({
    mutationFn: async ({ userId, isVerified }: { userId: string; isVerified: boolean }) => {
      const res = await api.put(`/admin/users/${userId}`, { isVerified });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
  });

  const changeRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await api.put(`/admin/users/${userId}/role`, { role });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
  });

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-400/10 text-red-400';
      case 'owner':
        return 'bg-purple-400/10 text-purple-400';
      default:
        return 'bg-accent-muted text-accent';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-text-secondary text-sm mt-1">
            Manage all registered users
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
            placeholder="Search users by name or email..."
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-bg-tertiary">
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-5">
                  User
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-5">
                  Role
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-5">
                  Status
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-5">
                  Joined
                </th>
                <th className="text-right text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-5">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-5 py-4">
                      <div className="animate-pulse h-6 bg-bg-tertiary rounded" />
                    </td>
                  </tr>
                ))
              ) : users && users.length > 0 ? (
                users.map((user) => (
                  <tr key={user._id} className="hover:bg-bg-tertiary/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-bg-tertiary border border-border flex items-center justify-center flex-shrink-0">
                          {user.avatar ? (
                            <img src={user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                          ) : (
                            <Users className="w-4 h-4 text-text-muted" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-text-primary">{user.name}</p>
                          <p className="text-xs text-text-muted">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getRoleBadgeColor(user.role)}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                          user.isVerified
                            ? 'bg-emerald-400/10 text-emerald-400'
                            : 'bg-yellow-400/10 text-yellow-400'
                        }`}
                      >
                        {user.isVerified ? 'Verified' : 'Unverified'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-text-muted">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() =>
                            toggleUserStatus.mutate({
                              userId: user._id,
                              isVerified: !user.isVerified,
                            })
                          }
                          disabled={toggleUserStatus.isPending}
                          className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-accent-muted transition-colors"
                          title={user.isVerified ? 'Unverify' : 'Verify'}
                        >
                          {user.isVerified ? (
                            <ShieldOff className="w-4 h-4" />
                          ) : (
                            <Shield className="w-4 h-4" />
                          )}
                        </button>
                        <select
                          value={user.role}
                          onChange={(e) =>
                            changeRole.mutate({ userId: user._id, role: e.target.value })
                          }
                          className="px-2 py-1 bg-bg-tertiary border border-border rounded text-xs text-text-secondary focus:border-accent outline-none"
                        >
                          <option value="player">Player</option>
                          <option value="owner">Owner</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <Users className="w-10 h-10 text-text-muted mx-auto mb-2" />
                    <p className="text-text-muted text-sm">No users found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
