import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Check, X, Clock, Ticket, Trash2, CheckSquare } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { format } from 'date-fns';
import { Navigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminRegistrations, useIsAdmin, useAdminEvents, useDeleteRegistration } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const statusIcons = {
  confirmed: Check,
  cancelled: X,
  pending: Clock,
};

const statusColors = {
  confirmed: 'bg-green-500/20 text-green-400 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
};

export default function AdminRegistrations() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: isAdmin, isLoading: roleLoading } = useIsAdmin();
  const { data: events } = useAdminEvents();
  const { mutate: deleteRegistration, isPending: isDeleting } = useDeleteRegistration();
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  
  const { data: registrations, isLoading } = useAdminRegistrations(
    eventFilter !== 'all' ? eventFilter : undefined
  );

  if (authLoading || roleLoading) {
    return (
      <AdminLayout title="Registrations">
        <Skeleton className="h-12 w-full bg-white/5 mb-6" />
        <div className="grid gap-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 bg-white/5" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const filteredRegistrations = registrations?.filter(
    (reg) =>
      (statusFilter === 'all' || reg.status === statusFilter) &&
      (reg.attendee_name.toLowerCase().includes(search.toLowerCase()) ||
      reg.attendee_email.toLowerCase().includes(search.toLowerCase()) ||
      reg.ticket_code.toLowerCase().includes(search.toLowerCase()))
  ) || [];

  const stats = {
    total: registrations?.length || 0,
    confirmed: registrations?.filter(r => r.status === 'confirmed').length || 0,
    pending: registrations?.filter(r => r.status === 'pending').length || 0,
    cancelled: registrations?.filter(r => r.status === 'cancelled').length || 0,
  };

  const allSelected = filteredRegistrations.length > 0 && selectedIds.size === filteredRegistrations.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < filteredRegistrations.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRegistrations.map(r => r.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    setIsBulkDeleting(true);
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      deleteRegistration(id);
    }
    setSelectedIds(new Set());
    setIsBulkDeleting(false);
  };

  return (
    <AdminLayout title="Registrations">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white/5 backdrop-blur-xl rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Ticket className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-white/50 text-sm">Total</p>
              <p className="text-white text-xl font-semibold">{stats.total}</p>
            </div>
          </div>
        </div>
        <div className="bg-white/5 backdrop-blur-xl rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/20">
              <Check className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-white/50 text-sm">Confirmed</p>
              <p className="text-white text-xl font-semibold">{stats.confirmed}</p>
            </div>
          </div>
        </div>
        <div className="bg-white/5 backdrop-blur-xl rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-yellow-500/20">
              <Clock className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-white/50 text-sm">Pending</p>
              <p className="text-white text-xl font-semibold">{stats.pending}</p>
            </div>
          </div>
        </div>
        <div className="bg-white/5 backdrop-blur-xl rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/20">
              <X className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-white/50 text-sm">Cancelled</p>
              <p className="text-white text-xl font-semibold">{stats.cancelled}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
          <Input
            placeholder="Search by name, email, or ticket code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-white/40"
          />
        </div>
        <Select value={eventFilter} onValueChange={setEventFilter}>
          <SelectTrigger className="w-full sm:w-64 bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Filter by event" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            {events?.map((event) => (
              <SelectItem key={event.id} value={event.id}>
                {event.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48 bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 mb-4">
          <span className="text-white/60 text-sm">{selectedIds.size} selected</span>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm" disabled={isBulkDeleting}>
                <Trash2 className="w-4 h-4 mr-1" /> Remove Selected
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {selectedIds.size} Registrations</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to remove {selectedIds.size} registration(s)? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleBulkDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Remove All
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      {/* Registrations Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-white/50 text-sm border-b border-white/10">
                <th className="p-4 font-medium w-10">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={toggleSelectAll}
                    className="border-white/30 data-[state=checked]:bg-primary"
                  />
                </th>
                <th className="p-4 font-medium">Attendee</th>
                <th className="p-4 font-medium">Event</th>
                <th className="p-4 font-medium">Ticket Code</th>
                <th className="p-4 font-medium">Amount</th>
                <th className="p-4 font-medium">Registered</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                 [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="p-4">
                      <Skeleton className="h-12 bg-white/5" />
                    </td>
                  </tr>
                ))
              ) : filteredRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-white/50">
                    No registrations found
                  </td>
                </tr>
              ) : (
                filteredRegistrations.map((reg) => {
                  const StatusIcon = statusIcons[reg.status];
                  return (
                    <tr key={reg.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="p-4">
                        <Checkbox
                          checked={selectedIds.has(reg.id)}
                          onCheckedChange={() => toggleSelect(reg.id)}
                          className="border-white/30 data-[state=checked]:bg-primary"
                        />
                      </td>
                      <td className="p-4">
                        <div>
                          <span className="text-white font-medium block">{reg.attendee_name}</span>
                          <span className="text-white/40 text-sm">{reg.attendee_email}</span>
                        </div>
                      </td>
                      <td className="p-4 text-white/60">
                        {(reg as any).events?.title || 'Unknown Event'}
                      </td>
                      <td className="p-4">
                        <code className="bg-white/10 px-2 py-1 rounded text-sm text-white/80">
                          {reg.ticket_code}
                        </code>
                      </td>
                      <td className="p-4 text-white/60">
                        {reg.amount_paid ? `₹${reg.amount_paid}` : 'Free'}
                      </td>
                      <td className="p-4 text-white/60">
                        {format(new Date(reg.created_at), 'MMM d, yyyy')}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${statusColors[reg.status]}`}>
                          <StatusIcon className="w-3 h-3" />
                          {reg.status.charAt(0).toUpperCase() + reg.status.slice(1)}
                        </span>
                      </td>
                      <td className="p-4">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-300 hover:bg-red-500/10">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove Registration</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to remove the registration for <strong>{reg.attendee_name}</strong> ({reg.ticket_code})? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteRegistration(reg.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                disabled={isDeleting}
                              >
                                Remove
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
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
