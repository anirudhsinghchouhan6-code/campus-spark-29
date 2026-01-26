import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Shield, User, Crown } from 'lucide-react';
import { format } from 'date-fns';
import { Navigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminUsers, useUpdateUserRole, useIsAdmin } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';
import { AppRole } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const roleIcons: Record<AppRole, typeof User> = {
  admin: Crown,
  moderator: Shield,
  user: User,
};

const roleColors: Record<AppRole, string> = {
  admin: 'bg-primary/20 text-primary border-primary/30',
  moderator: 'bg-accent/20 text-accent border-accent/30',
  user: 'bg-white/10 text-white/70 border-white/20',
};

export default function AdminUsers() {
  const { user: currentUser, isLoading: authLoading } = useAuth();
  const { data: isAdmin, isLoading: roleLoading } = useIsAdmin();
  const { data: users, isLoading } = useAdminUsers();
  const updateRole = useUpdateUserRole();
  const [search, setSearch] = useState('');

  if (authLoading || roleLoading) {
    return (
      <AdminLayout title="Users">
        <Skeleton className="h-12 w-full bg-white/5 mb-6" />
        <div className="grid gap-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 bg-white/5" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  if (!currentUser || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const filteredUsers = users?.filter(
    (user) =>
      user.display_name?.toLowerCase().includes(search.toLowerCase()) ||
      user.email?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const handleRoleChange = async (userId: string, role: AppRole) => {
    await updateRole.mutateAsync({ userId, role });
  };

  return (
    <AdminLayout title="Users">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
          <Input
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-white/40"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white/5 backdrop-blur-xl rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Crown className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-white/50 text-sm">Admins</p>
              <p className="text-white text-xl font-semibold">
                {users?.filter(u => u.role === 'admin').length || 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white/5 backdrop-blur-xl rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/20">
              <Shield className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-white/50 text-sm">Moderators</p>
              <p className="text-white text-xl font-semibold">
                {users?.filter(u => u.role === 'moderator').length || 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white/5 backdrop-blur-xl rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white/10">
              <User className="w-5 h-5 text-white/70" />
            </div>
            <div>
              <p className="text-white/50 text-sm">Users</p>
              <p className="text-white text-xl font-semibold">
                {users?.filter(u => u.role === 'user').length || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-white/50 text-sm border-b border-white/10">
                <th className="p-4 font-medium">User</th>
                <th className="p-4 font-medium">Enrollment</th>
                <th className="p-4 font-medium">Joined</th>
                <th className="p-4 font-medium">Role</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={4} className="p-4">
                      <Skeleton className="h-12 bg-white/5" />
                    </td>
                  </tr>
                ))
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-white/50">
                    No users found
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const RoleIcon = roleIcons[user.role as AppRole];
                  return (
                    <tr key={user.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                            <span className="text-primary font-semibold">
                              {user.display_name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || 'U'}
                            </span>
                          </div>
                          <div>
                            <span className="text-white font-medium block">
                              {user.display_name || 'Unknown'}
                            </span>
                            <span className="text-white/40 text-sm">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-white/60">
                        {user.enrollment_number || '-'}
                      </td>
                      <td className="p-4 text-white/60">
                        {format(new Date(user.created_at), 'MMM d, yyyy')}
                      </td>
                      <td className="p-4">
                        <Select
                          value={user.role}
                          onValueChange={(value) => handleRoleChange(user.user_id, value as AppRole)}
                          disabled={user.user_id === currentUser?.id}
                        >
                          <SelectTrigger className={`w-32 ${roleColors[user.role as AppRole]} border`}>
                            <div className="flex items-center gap-2">
                              <RoleIcon className="w-4 h-4" />
                              <SelectValue />
                            </div>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">
                              <div className="flex items-center gap-2">
                                <Crown className="w-4 h-4" />
                                Admin
                              </div>
                            </SelectItem>
                            <SelectItem value="moderator">
                              <div className="flex items-center gap-2">
                                <Shield className="w-4 h-4" />
                                Moderator
                              </div>
                            </SelectItem>
                            <SelectItem value="user">
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4" />
                                User
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
