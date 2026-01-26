import { motion } from 'framer-motion';
import {
  Calendar,
  Users,
  Ticket,
  IndianRupee,
  Star,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { StatsCard } from '@/components/admin/StatsCard';
import { useAdminStats, useAdminEvents, useIsAdmin } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { Navigate } from 'react-router-dom';

const COLORS = ['hsl(345, 70%, 35%)', 'hsl(35, 85%, 55%)', 'hsl(200, 70%, 50%)', 'hsl(150, 60%, 45%)', 'hsl(280, 60%, 50%)', 'hsl(0, 70%, 55%)'];

export default function AdminDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: isAdmin, isLoading: roleLoading } = useIsAdmin();
  const { data: stats, isLoading: statsLoading } = useAdminStats();
  const { data: events, isLoading: eventsLoading } = useAdminEvents();

  if (authLoading || roleLoading) {
    return (
      <AdminLayout title="Dashboard">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl bg-white/5" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  // Prepare chart data
  const categoryData = events
    ? Object.entries(
        events.reduce((acc, event) => {
          acc[event.category] = (acc[event.category] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      ).map(([name, value]) => ({ name, value }))
    : [];

  const recentEvents = events?.slice(0, 5) || [];

  // Mock trend data (in production, this would come from actual analytics)
  const trendData = [
    { name: 'Jan', registrations: 120, events: 8 },
    { name: 'Feb', registrations: 180, events: 12 },
    { name: 'Mar', registrations: 150, events: 10 },
    { name: 'Apr', registrations: 220, events: 15 },
    { name: 'May', registrations: 280, events: 18 },
    { name: 'Jun', registrations: 350, events: 22 },
  ];

  return (
    <AdminLayout title="Dashboard">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Events"
          value={statsLoading ? '...' : stats?.totalEvents || 0}
          icon={Calendar}
          color="primary"
          index={0}
        />
        <StatsCard
          title="Total Users"
          value={statsLoading ? '...' : stats?.totalUsers || 0}
          icon={Users}
          color="blue"
          index={1}
        />
        <StatsCard
          title="Registrations"
          value={statsLoading ? '...' : stats?.confirmedRegistrations || 0}
          icon={Ticket}
          color="green"
          index={2}
        />
        <StatsCard
          title="Total Revenue"
          value={statsLoading ? '...' : `₹${(stats?.totalRevenue || 0).toLocaleString()}`}
          icon={IndianRupee}
          color="gold"
          index={3}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Registrations Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Registration Trends</h3>
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
              <YAxis stroke="rgba(255,255,255,0.5)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(0, 15%, 12%)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  color: 'white',
                }}
              />
              <Line
                type="monotone"
                dataKey="registrations"
                stroke="hsl(345, 70%, 50%)"
                strokeWidth={3}
                dot={{ fill: 'hsl(345, 70%, 50%)', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Events by Category */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Events by Category</h3>
            <Star className="w-5 h-5 text-accent" />
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {categoryData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(0, 15%, 12%)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  color: 'white',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Recent Events */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white">Recent Events</h3>
          <Link to="/admin/events">
            <Button variant="ghost" className="text-primary hover:text-primary hover:bg-primary/10">
              View All
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-white/50 text-sm border-b border-white/10">
                <th className="pb-4 font-medium">Event</th>
                <th className="pb-4 font-medium">Category</th>
                <th className="pb-4 font-medium">Date</th>
                <th className="pb-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {eventsLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={4} className="py-4">
                      <Skeleton className="h-8 bg-white/5" />
                    </td>
                  </tr>
                ))
              ) : (
                recentEvents.map((event) => (
                  <tr key={event.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                          <Calendar className="w-5 h-5 text-primary" />
                        </div>
                        <span className="text-white font-medium">{event.title}</span>
                      </div>
                    </td>
                    <td className="py-4">
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white/70">
                        {event.category}
                      </span>
                    </td>
                    <td className="py-4 text-white/60">
                      {format(new Date(event.start_date), 'MMM d, yyyy')}
                    </td>
                    <td className="py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          event.is_published
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-yellow-500/20 text-yellow-400'
                        }`}
                      >
                        {event.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
