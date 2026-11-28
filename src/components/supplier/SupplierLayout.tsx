import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  ChevronsUpDown,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  UploadCloud,
  User,
  X,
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
import { useSupplierBookings, useSupplierProfile } from '@/hooks/useSupplier';
import { cn } from '@/lib/utils';

const navGroups = [
  { label: 'Overview', items: [{ href: '/supplier', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'Portfolio',
    items: [
      { href: '/supplier/properties', label: 'Properties', icon: Building2 },
      { href: '/supplier/bulk-upload', label: 'Bulk upload', icon: UploadCloud },
    ],
  },
  { label: 'Operations', items: [{ href: '/supplier/bookings', label: 'Bookings', icon: CalendarCheck, badge: true }] },
];

const notifications = [
  { title: 'New booking received', body: 'Riverside Loft · 3 nights', time: '5m ago', unread: true },
  { title: 'Stay extended', body: 'Old Town Apartment · +3 nights', time: '1h ago', unread: true },
  { title: 'Payout processed', body: 'Weekly payout sent to your bank', time: 'Yesterday', unread: false },
];

interface SupplierLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export function SupplierLayout({ children, title = 'Dashboard' }: SupplierLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { data: profile } = useSupplierProfile();
  const { data: bookings } = useSupplierBookings();
  const upcomingCount = (bookings ?? []).filter((b) => new Date(b.checkIn) > new Date()).length;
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
    const base = location.pathname.startsWith('/supplier/bookings') ? '/supplier/bookings' : '/supplier';
    navigate(q ? `${base}?q=${encodeURIComponent(q)}` : base);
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
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased [&_h1]:font-sans [&_h2]:font-sans [&_h3]:font-sans">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-zinc-900/30 backdrop-blur-[2px] lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-full w-60 flex-col border-r border-zinc-200 bg-white transition-transform duration-300 lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-zinc-100 px-4">
          <Link to="/supplier" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0f3d2e] text-[13px] font-bold text-white">G</span>
            <span className="text-[15px] font-semibold tracking-tight">Grhum</span>
            <span className="rounded border border-zinc-200 px-1.5 py-px text-[10px] font-medium text-zinc-500">Partner</span>
          </Link>
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} className="h-8 w-8 lg:hidden">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-3">
          <button className="flex w-full items-center gap-2.5 rounded-lg border border-zinc-200 px-2.5 py-2 text-left transition-colors hover:bg-zinc-50">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 text-[11px] font-semibold text-emerald-700">
              {(profile?.companyName ?? 'S').slice(0, 2).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[13px] font-medium">{profile?.companyName ?? '—'}</span>
              <span className="block text-[11px] text-zinc-500">Partner #{profile?.partnerId ?? '—'}</span>
            </span>
            <ChevronsUpDown className="h-3.5 w-3.5 text-zinc-400" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-2.5 pb-1.5 text-[11px] font-medium text-zinc-400">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        'relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                        isActive ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900',
                      )}
                    >
                      {isActive && <motion.span layoutId="supplier-nav" className="absolute -left-3 top-1.5 h-5 w-[3px] rounded-r bg-emerald-600" />}
                      <item.icon className={cn('h-4 w-4', isActive ? 'text-emerald-700' : 'text-zinc-400')} />
                      {item.label}
                      {'badge' in item && upcomingCount > 0 && (
                        <span className="ml-auto rounded-full bg-zinc-100 px-1.5 text-[11px] font-medium tabular-nums text-zinc-600">{upcomingCount}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-zinc-100 p-3">
          <a href="mailto:partners@example.com" className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900">
            <HelpCircle className="h-4 w-4 text-zinc-400" /> Partner support
          </a>
          <a href="#" onClick={(e) => e.preventDefault()} className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900">
            <Settings className="h-4 w-4 text-zinc-400" /> Settings
          </a>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/80 backdrop-blur-xl">
          <div className="flex h-14 items-center gap-3 px-4 lg:px-8">
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="h-8 w-8 lg:hidden">
              <Menu className="h-4 w-4" />
            </Button>
            <nav className="hidden items-center gap-1.5 text-[13px] md:flex">
              <span className="text-zinc-500">Supplier</span>
              <ChevronRight className="h-3.5 w-3.5 text-zinc-300" />
              <span className="font-medium text-zinc-900">{title}</span>
            </nav>

            <form onSubmit={handleSearch} className="relative ml-auto w-full max-w-sm">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bookings, guests, postcodes…"
                className="h-8 rounded-md border-zinc-200 bg-zinc-50 pl-8 pr-14 text-[13px] shadow-none placeholder:text-zinc-400 focus-visible:bg-white focus-visible:ring-1 focus-visible:ring-emerald-600/40 focus-visible:ring-offset-0"
              />
              <kbd className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-zinc-200 bg-white px-1.5 font-mono text-[10px] text-zinc-500 sm:block">⌘K</kbd>
            </form>

            <div className="flex items-center gap-1">
              <span className="hidden items-center gap-1.5 px-2 text-[13px] text-zinc-500 xl:flex">
                <CalendarDays className="h-3.5 w-3.5" /> {format(today, 'EEE, d MMM yyyy')}
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-8 w-8 text-zinc-500 hover:text-zinc-900" aria-label="Notifications">
                    <Bell className="h-4 w-4" />
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-600 ring-2 ring-white" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-0">
                  <DropdownMenuLabel className="px-3 py-2.5 text-[13px]">Notifications</DropdownMenuLabel>
                  <DropdownMenuSeparator className="my-0" />
                  {notifications.map((n) => (
                    <DropdownMenuItem key={n.title} className="flex items-start gap-2.5 rounded-none px-3 py-2.5">
                      <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', n.unread ? 'bg-emerald-600' : 'bg-transparent')} />
                      <span>
                        <span className="block text-[13px] font-medium">{n.title}</span>
                        <span className="block text-xs text-zinc-500">
                          {n.body} · {n.time}
                        </span>
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#0f3d2e] text-[11px] font-semibold text-white ring-offset-2 transition hover:ring-2 hover:ring-zinc-200" aria-label="Account menu">
                    {initials}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="leading-tight">
                    <span className="block text-[13px]">{accountName}</span>
                    <span className="block truncate text-xs font-normal text-zinc-500">{user?.email ?? 'Supplier account'}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <User className="mr-2 h-4 w-4" /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Settings className="mr-2 h-4 w-4" /> Account settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-red-600 focus:text-red-600">
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
