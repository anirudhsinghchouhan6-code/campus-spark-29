import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
  LayoutDashboard,
  Building2,
  UploadCloud,
  CalendarCheck,
  Search,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  LifeBuoy,
  LogOut,
  Menu,
  X,
  Settings,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useSupplierProfile } from '@/hooks/useSupplier';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/supplier', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/supplier/properties', label: 'Properties', icon: Building2 },
  { href: '/supplier/bulk-upload', label: 'Bulk upload', icon: UploadCloud },
  { href: '/supplier/bookings', label: 'Bookings', icon: CalendarCheck },
];

const notifications = [
  { title: 'New booking received', body: 'Riverside Loft · 3 nights', time: '5m ago' },
  { title: 'Stay extended', body: 'Old Town Apartment · +3 nights', time: '1h ago' },
  { title: 'Payout processed', body: 'Weekly payout sent to your bank', time: 'Yesterday' },
];

interface SupplierLayoutProps {
  children: React.ReactNode;
}

export function SupplierLayout({ children }: SupplierLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { data: profile } = useSupplierProfile();
  const today = new Date();
  const searchRef = useRef<HTMLInputElement>(null);
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [search, setSearch] = useState(urlQuery);

  useEffect(() => setSearch(urlQuery), [urlQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/supplier?q=${encodeURIComponent(q)}` : '/supplier');
  };

  const accountName = profile?.accountName ?? 'Supplier';
  const initials = accountName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="dark min-h-screen bg-gradient-to-br from-[hsl(160,30%,5%)] via-[hsl(165,25%,8%)] to-[hsl(170,35%,11%)] text-white">
      {/* Ambient glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-teal-400/5 blur-3xl" />
      </div>

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-64 z-50 transition-transform duration-300 lg:translate-x-0',
          'bg-[hsl(162,35%,7%)]/90 backdrop-blur-xl border-r border-white/10',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-6 py-6">
            <Link to="/supplier" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-lg shadow-emerald-500/30">
                <Building2 className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="font-display text-lg font-bold leading-none tracking-tight">Grhum</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300/70">
                  Supplier portal
                </p>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <p className="px-6 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Manage</p>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'group relative flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive ? 'text-white' : 'text-white/60 hover:bg-white/5 hover:text-white',
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="supplier-nav-active"
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/25"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <item.icon className="relative h-4 w-4" />
                  <span className="relative">{item.label}</span>
                  {isActive && <ChevronRight className="relative ml-auto h-4 w-4" />}
                </Link>
              );
            })}
          </nav>

          <div className="m-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <LifeBuoy className="h-4 w-4 text-emerald-300" /> Need help?
            </div>
            <p className="mt-1 text-xs leading-relaxed text-white/50">
              Our partner team can help with listings, bookings and payments.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 h-8 w-full border-white/15 bg-transparent text-xs text-white hover:bg-white/10 hover:text-white"
              asChild
            >
              <a href="mailto:partners@example.com">
                Contact support <ChevronRight className="ml-1 h-3 w-3" />
              </a>
            </Button>
          </div>
        </div>
      </aside>

      <div className="relative lg:ml-64">
        {/* Top bar */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[hsl(162,30%,6%)]/70 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 lg:px-8">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-white hover:bg-white/10"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <form onSubmit={handleSearch} className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <Input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search property, reference, city or postcode..."
                className="h-10 rounded-xl border-white/10 bg-white/5 pl-9 pr-14 text-sm text-white placeholder:text-white/40 focus-visible:ring-emerald-400/50"
              />
              <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-white/50 sm:block">
                Ctrl K
              </kbd>
            </form>

            <div className="ml-auto flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 md:flex">
                <CalendarDays className="h-4 w-4 text-emerald-300" />
                <div className="leading-tight">
                  <p className="text-xs font-semibold">{format(today, 'EEEE')}</p>
                  <p className="text-[10px] text-white/50">{format(today, 'd MMM yyyy')}</p>
                </div>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative h-10 w-10 rounded-xl border border-white/10 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                  >
                    <Bell className="h-4 w-4" />
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[hsl(162,30%,6%)]" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {notifications.map((n) => (
                    <DropdownMenuItem key={n.title} className="flex flex-col items-start gap-0.5 py-2">
                      <span className="text-sm font-medium">{n.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {n.body} · {n.time}
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 py-1.5 pl-1.5 pr-3 text-left transition-colors hover:bg-white/10">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 text-[11px] font-bold">
                      {initials}
                    </span>
                    <span className="hidden leading-tight sm:block">
                      <span className="block text-xs font-semibold">{accountName}</span>
                      <span className="block text-[10px] text-white/50">Supplier account</span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-white/50" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">{user?.email ?? accountName}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <User className="mr-2 h-4 w-4" /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Settings className="mr-2 h-4 w-4" /> Account settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-red-500 focus:text-red-500">
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
