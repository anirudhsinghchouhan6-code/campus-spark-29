import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { differenceInCalendarDays, format } from 'date-fns';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Eye,
  Home,
  Inbox,
  LineChart as LineChartIcon,
  LogIn,
  LogOut,
  MoreHorizontal,
  Plus,
  Radio,
  Repeat,
  Search,
  TimerReset,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { SupplierLayout } from '@/components/supplier/SupplierLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  formatMoney,
  nightsBetween,
  useBookingTracker,
  useSupplierBookings,
  useSupplierProfile,
  useSupplierStats,
  useSupplierTrend,
  type PaymentStatus,
  type SupplierBooking,
  type TrackerKey,
  type TrendPeriod,
} from '@/hooks/useSupplier';
import { cn } from '@/lib/utils';

const glass = 'rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-xl shadow-black/20';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
});

function greeting(date: Date) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const paymentStyles: Record<PaymentStatus, string> = {
  paid: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  pending: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  partial: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  refunded: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
};

function Pill({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ring-inset', className)}>
      {children}
    </span>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  badge,
  action,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10">
          <Icon className="h-5 w-5 text-emerald-300" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-sans text-base font-semibold text-white">{title}</h2>
            {badge}
          </div>
          <p className="text-xs text-white/50">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

/* ---------------- Hero ---------------- */

function Hero({ inHouse, arriving, leaving }: { inHouse: number; arriving: number; leaving: number }) {
  const { data: profile, isLoading } = useSupplierProfile();
  const now = new Date();

  return (
    <motion.section
      {...fadeUp(0)}
      className="relative overflow-hidden rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-700 via-teal-800 to-[hsl(170,45%,12%)] p-6 shadow-2xl shadow-emerald-900/40 lg:p-8"
    >
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-6rem] left-1/3 h-56 w-56 rounded-full bg-teal-300/10 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '22px 22px',
        }}
      />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/30 bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-50 backdrop-blur">
            <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" />
            Verified Supplier Partner
            {profile && <span className="text-emerald-100/70">· #{profile.partnerId}</span>}
          </span>
          <p className="mt-4 text-sm text-emerald-50/80">{greeting(now)},</p>
          {isLoading ? (
            <Skeleton className="mt-1 h-9 w-56 bg-white/10" />
          ) : (
            <h1 className="font-display text-3xl font-bold tracking-tight text-white lg:text-4xl">
              {profile?.companyName}
            </h1>
          )}
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-50/70">
            Here is your live performance snapshot: property occupancy, guest arrivals, and real-time revenue
            synchronised with CRM.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild className="rounded-xl bg-white text-emerald-900 shadow-lg shadow-black/20 hover:bg-emerald-50">
              <Link to="/supplier/properties">
                <Plus className="mr-1.5 h-4 w-4" /> Add Property
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-xl border-white/25 bg-white/5 text-white backdrop-blur hover:bg-white/15 hover:text-white"
            >
              <Link to="/supplier/bookings">
                <CalendarDays className="mr-1.5 h-4 w-4" /> View Bookings
              </Link>
            </Button>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.25 }}
          className="w-full rounded-2xl border border-white/15 bg-black/20 p-5 backdrop-blur-xl sm:w-64"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-50/70">
            <CalendarDays className="h-3.5 w-3.5" />
            {format(now, 'EEEE, d MMM yyyy')}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/20 ring-1 ring-emerald-300/30">
              <Home className="h-5 w-5 text-emerald-200" />
            </div>
            <div>
              <p className="text-3xl font-bold leading-none text-white">{inHouse}</p>
              <p className="mt-1 text-xs font-medium text-emerald-50/80">Guests in house</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-center text-[11px]">
            <div className="rounded-lg bg-white/5 py-1.5">
              <span className="font-semibold text-white">{arriving}</span>
              <span className="text-emerald-50/60"> arriving</span>
            </div>
            <div className="rounded-lg bg-white/5 py-1.5">
              <span className="font-semibold text-white">{leaving}</span>
              <span className="text-emerald-50/60"> leaving</span>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}

/* ---------------- Stat cards ---------------- */

const statAccents = {
  emerald: { icon: 'from-emerald-400 to-emerald-600 shadow-emerald-500/30', glow: 'bg-emerald-500/10', text: 'text-emerald-300' },
  sky: { icon: 'from-sky-400 to-blue-600 shadow-sky-500/30', glow: 'bg-sky-500/10', text: 'text-sky-300' },
  amber: { icon: 'from-amber-400 to-orange-500 shadow-amber-500/30', glow: 'bg-amber-500/10', text: 'text-amber-300' },
};

function StatCard({
  icon: Icon,
  label,
  hint,
  value,
  trend,
  href,
  accent,
  index,
  loading,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  value?: number;
  trend: string;
  href: string;
  accent: keyof typeof statAccents;
  index: number;
  loading: boolean;
}) {
  const a = statAccents[accent];
  return (
    <motion.div {...fadeUp(0.1 + index * 0.08)} whileHover={{ y: -3 }}>
      <Link to={href} className={cn(glass, 'group relative block overflow-hidden p-5 transition-colors hover:border-white/20')}>
        <div className={cn('pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl', a.glow)} />
        <div className="relative flex items-start justify-between">
          <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg', a.icon)}>
            <Icon className="h-5 w-5 text-white" />
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/60 transition-all group-hover:translate-x-0.5 group-hover:bg-white/10 group-hover:text-white">
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
        <div className="relative mt-4">
          {loading ? (
            <Skeleton className="h-8 w-16 bg-white/10" />
          ) : (
            <p className="text-3xl font-bold tracking-tight text-white">{value}</p>
          )}
          <p className="mt-1 text-sm font-medium text-white/80">{label}</p>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className={cn('inline-flex items-center gap-0.5 font-medium', a.text)}>
              <TrendingUp className="h-3.5 w-3.5" /> {trend}
            </span>
            <span className="text-white/40">· {hint}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

/* ---------------- Guest movement ---------------- */

function MovementPanel({
  kind,
  count,
  guests,
  loading,
}: {
  kind: 'arrivals' | 'departures';
  count: number;
  guests: SupplierBooking[];
  loading: boolean;
}) {
  const isArrival = kind === 'arrivals';
  const Icon = isArrival ? LogIn : LogOut;
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border p-5',
        isArrival
          ? 'border-emerald-400/25 bg-gradient-to-br from-emerald-500/15 to-emerald-500/[0.02]'
          : 'border-amber-400/25 bg-gradient-to-br from-amber-500/15 to-amber-500/[0.02]',
      )}
    >
      <Users
        className={cn(
          'pointer-events-none absolute -bottom-4 -right-2 h-28 w-28',
          isArrival ? 'text-emerald-400/10' : 'text-amber-400/10',
        )}
      />
      <div className="relative flex items-start justify-between">
        <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', isArrival ? 'bg-emerald-400/20 text-emerald-300' : 'bg-amber-400/20 text-amber-300')}>
          <Icon className="h-4 w-4" />
        </div>
        <Pill className={cn('normal-case', isArrival ? paymentStyles.paid : paymentStyles.pending)}>{isArrival ? 'Check-in' : 'Check-out'}</Pill>
      </div>
      <p className="relative mt-4 text-sm font-medium text-white/80">{isArrival ? 'Arrivals today' : 'Departures today'}</p>
      {loading ? (
        <Skeleton className="relative mt-1 h-10 w-12 bg-white/10" />
      ) : (
        <p className="relative text-4xl font-bold text-white">{count}</p>
      )}
      <div className="relative mt-3 flex -space-x-2">
        {guests.slice(0, 4).map((g) => (
          <span
            key={g.id}
            title={g.guestName}
            className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[hsl(165,30%,9%)] bg-white/15 text-[10px] font-semibold text-white"
          >
            {g.guestName.split(' ').map((w) => w[0]).join('')}
          </span>
        ))}
      </div>
      <Link
        to="/supplier/bookings"
        className={cn('relative mt-3 inline-flex items-center gap-1 text-xs font-medium hover:underline', isArrival ? 'text-emerald-300' : 'text-amber-300')}
      >
        {isArrival ? 'Guests checking in' : 'Guests checking out'} <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

/* ---------------- Booking tracker ---------------- */

const trackerTiles: {
  key: TrackerKey;
  label: string;
  tab: string;
  icon: LucideIcon;
  color: string;
}[] = [
  { key: 'inHouse', label: 'In house now', tab: 'Ongoing', icon: Home, color: 'emerald' },
  { key: 'arriving', label: 'Arriving today', tab: 'Arriving today', icon: LogIn, color: 'sky' },
  { key: 'leaving', label: 'Leaving today', tab: 'Leaving today', icon: LogOut, color: 'amber' },
  { key: 'ending7', label: 'Ending ≤ 7 days', tab: 'Ending ≤ 7 days', icon: TimerReset, color: 'rose' },
  { key: 'upcoming', label: 'Upcoming', tab: 'Upcoming', icon: CalendarClock, color: 'teal' },
  { key: 'extended', label: 'Extended stays', tab: 'Extended', icon: Repeat, color: 'violet' },
];

const tileColors: Record<string, { border: string; text: string; bar: string }> = {
  emerald: { border: 'border-emerald-400/60 shadow-emerald-500/20', text: 'text-emerald-300', bar: 'bg-emerald-400' },
  sky: { border: 'border-sky-400/60 shadow-sky-500/20', text: 'text-sky-300', bar: 'bg-sky-400' },
  amber: { border: 'border-amber-400/60 shadow-amber-500/20', text: 'text-amber-300', bar: 'bg-amber-400' },
  rose: { border: 'border-rose-400/60 shadow-rose-500/20', text: 'text-rose-300', bar: 'bg-rose-400' },
  teal: { border: 'border-teal-400/60 shadow-teal-500/20', text: 'text-teal-300', bar: 'bg-teal-400' },
  violet: { border: 'border-violet-400/60 shadow-violet-500/20', text: 'text-violet-300', bar: 'bg-violet-400' },
};

function tileCaption(key: TrackerKey, list: SupplierBooking[], today: Date, currency: string) {
  switch (key) {
    case 'inHouse': {
      const nightsLeft = list.reduce((s, b) => s + differenceInCalendarDays(new Date(b.checkOut), today), 0);
      return `${nightsLeft} nights still to run · ${formatMoney(list.reduce((s, b) => s + b.payout, 0), currency)}`;
    }
    case 'arriving':
      return 'check-in today';
    case 'leaving':
      return 'check-out today';
    case 'ending7':
      return 'prepare turnover · extension possible';
    case 'upcoming': {
      const in7 = list.filter((b) => differenceInCalendarDays(new Date(b.checkIn), today) <= 7).length;
      return `${in7} in 7 days · ${list.length} in 30 days`;
    }
    case 'extended': {
      const nights = list.reduce((s, b) => s + b.extensionNights, 0);
      return `+${nights} nights · ${formatMoney(list.reduce((s, b) => s + b.extensionPayout, 0), currency)}`;
    }
  }
}

function matchesQuery(b: SupplierBooking, query: string) {
  const q = query.trim().toLowerCase();
  return !q || [b.reference, b.guestName, b.propertyName, b.propertyCity, b.propertyPostcode].some((v) =>
      v.toLowerCase().includes(q),
    );
}

function BookingTracker() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const { today, groups } = useBookingTracker(bookings);
  const [active, setActive] = useState<TrackerKey>('inHouse');
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);

  const rows = useMemo(() => groups[active].filter((b) => matchesQuery(b, query)), [groups, active, query]);

  // Top-bar search lands here via ?q=: jump to the first tab that has a match.
  useEffect(() => {
    setQuery(urlQuery);
    if (!urlQuery || !bookings) return;
    const tab = trackerTiles.find((t) => groups[t.key].some((b) => matchesQuery(b, urlQuery)));
    if (tab) setActive(tab.key);
    document.getElementById('booking-tracker')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery, bookings]);

  return (
    <motion.section id="booking-tracker" {...fadeUp(0.35)} className={cn(glass, 'scroll-mt-20 p-5 lg:p-6')}>
      <SectionHeader
        icon={Radio}
        title="Booking tracker"
        subtitle={`Who is staying now and who arrives next · based on ${format(today, 'dd/MM/yyyy')} · your properties only`}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            Live
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {trackerTiles.map((tile, i) => {
          const c = tileColors[tile.color];
          const isActive = active === tile.key;
          const list = groups[tile.key];
          return (
            <motion.button
              key={tile.key}
              type="button"
              onClick={() => setActive(tile.key)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.05 }}
              whileHover={{ y: -2 }}
              className={cn(
                'relative overflow-hidden rounded-xl border bg-white/[0.03] p-4 text-left transition-all',
                isActive ? cn('shadow-lg bg-white/[0.07]', c.border) : 'border-white/10 hover:border-white/20',
              )}
            >
              <span className={cn('absolute inset-y-0 left-0 w-1', c.bar, isActive ? 'opacity-100' : 'opacity-40')} />
              <div className="flex items-center justify-between">
                <p className={cn('text-[10px] font-semibold uppercase tracking-wider', c.text)}>{tile.label}</p>
                <tile.icon className={cn('h-3.5 w-3.5', c.text)} />
              </div>
              {isLoading ? (
                <Skeleton className="mt-2 h-7 w-10 bg-white/10" />
              ) : (
                <p className="mt-1 text-2xl font-bold text-white">{list.length}</p>
              )}
              <p className="mt-1 truncate text-[11px] text-white/50">
                {isLoading ? '—' : tileCaption(tile.key, list, today, currency)}
              </p>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={active} onValueChange={(v) => setActive(v as TrackerKey)}>
          <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
            {trackerTiles.map((tile) => (
              <TabsTrigger
                key={tile.key}
                value={tile.key}
                className="rounded-lg px-3 py-1.5 text-xs text-white/60 data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-md"
              >
                {tile.tab}
                <span className="ml-1.5 rounded-full bg-black/25 px-1.5 text-[10px]">{groups[tile.key].length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <div className="relative w-full lg:w-64">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Booking, guest, property"
              className="h-9 rounded-xl border-white/10 bg-white/5 pl-8 text-xs text-white placeholder:text-white/40 focus-visible:ring-emerald-400/50"
            />
          </div>
          <Pill className="whitespace-nowrap normal-case bg-amber-500/15 text-amber-300 ring-amber-500/30">
            {rows.length} bookings
          </Pill>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
        <Table>
          <TableHeader>
            <TableRow className="border-white/10 bg-white/[0.06] hover:bg-white/[0.06]">
              {['Booking', 'Guest', 'Property', 'Check-in', 'Check-out', 'Stay', 'Extensions', 'Your payout', 'Payment'].map(
                (h) => (
                  <TableHead key={h} className="h-10 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-white/50">
                    {h}
                    {h === 'Your payout' && <span className="ml-1 normal-case tracking-normal text-white/30">(excl. vat)</span>}
                  </TableHead>
                ),
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(4)].map((_, i) => (
                <TableRow key={i} className="border-white/5 hover:bg-transparent">
                  {[...Array(9)].map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full bg-white/10" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={9}>
                  <EmptyState title="No bookings in this view" subtitle="Try another tab or clear the search." />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((b, i) => {
                const nights = nightsBetween(b.checkIn, b.checkOut);
                const elapsed = Math.min(Math.max(differenceInCalendarDays(today, new Date(b.checkIn)), 0), nights);
                return (
                  <motion.tr
                    key={b.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b border-white/5 text-white/80 transition-colors hover:bg-white/[0.04]"
                  >
                    <TableCell className="font-mono text-xs text-emerald-300">{b.reference}</TableCell>
                    <TableCell>
                      <p className="font-medium text-white">{b.guestName}</p>
                      <p className="text-[11px] text-white/40">{b.guests} guest{b.guests > 1 ? 's' : ''}</p>
                    </TableCell>
                    <TableCell>
                      <p className="whitespace-nowrap text-white">{b.propertyName}</p>
                      <p className="text-[11px] text-white/40">{b.propertyCity}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{format(new Date(b.checkIn), 'd MMM yyyy')}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{format(new Date(b.checkOut), 'd MMM yyyy')}</TableCell>
                    <TableCell className="min-w-[110px]">
                      <p className="text-xs">
                        {elapsed}/{nights} nights
                      </p>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                          style={{ width: `${(elapsed / nights) * 100}%` }}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {b.extensionNights > 0 ? (
                        <Pill className="normal-case bg-violet-500/15 text-violet-300 ring-violet-500/30">+{b.extensionNights} nights</Pill>
                      ) : (
                        <span className="text-white/30">—</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-semibold text-white">
                      {formatMoney(b.payout + b.extensionPayout, currency)}
                    </TableCell>
                    <TableCell>
                      <Pill className={paymentStyles[b.paymentStatus]}>{b.paymentStatus}</Pill>
                    </TableCell>
                  </motion.tr>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </motion.section>
  );
}

function EmptyState({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 ring-1 ring-white/10">
        <Inbox className="h-5 w-5 text-white/40" />
      </div>
      <p className="mt-3 text-sm font-medium text-white">{title}</p>
      <p className="text-xs text-white/40">{subtitle}</p>
    </div>
  );
}

/* ---------------- Upcoming bookings ---------------- */

function UpcomingBookings() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const { today, groups } = useBookingTracker(bookings);
  const upcoming = groups.upcoming
    .filter((b) => differenceInCalendarDays(new Date(b.checkIn), today) <= 14)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  return (
    <motion.section {...fadeUp(0.45)} className={cn(glass, 'p-5 lg:col-span-3 lg:p-6')}>
      <SectionHeader
        icon={CalendarPlus}
        title="Upcoming bookings"
        subtitle="Nearest upcoming guest reservations"
        badge={<Pill className="bg-sky-500/15 normal-case text-sky-300 ring-sky-500/30">Next 14 days</Pill>}
        action={
          <Link to="/supplier/bookings" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:underline">
            View all <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />
      <Table className="[&_td]:px-3 [&_th]:px-3">
        <TableHeader>
          <TableRow className="border-white/10 hover:bg-transparent">
            {['Guest', 'Property', 'Dates', 'Your amount', 'Status', ''].map((h, i) => (
              <TableHead
                key={i}
                className={cn('h-9 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-white/50', i === 5 && 'text-right')}
              >
                {h || 'Actions'}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            [...Array(4)].map((_, i) => (
              <TableRow key={i} className="border-white/5 hover:bg-transparent">
                <TableCell colSpan={6}>
                  <Skeleton className="h-8 w-full bg-white/10" />
                </TableCell>
              </TableRow>
            ))
          ) : upcoming.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={6}>
                <EmptyState title="No upcoming bookings" subtitle="New reservations will appear here." />
              </TableCell>
            </TableRow>
          ) : (
            upcoming.map((b) => {
              const inDays = differenceInCalendarDays(new Date(b.checkIn), today);
              return (
                <TableRow key={b.id} className="border-white/5 text-white/80 hover:bg-white/[0.04]">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/30 to-teal-500/30 text-[11px] font-semibold text-white">
                        {b.guestName.split(' ').map((w) => w[0]).join('')}
                      </span>
                      <div>
                        <p className="whitespace-nowrap font-medium text-white">{b.guestName}</p>
                        <p className="font-mono text-[10px] text-white/40">{b.reference}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{b.propertyName}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {format(new Date(b.checkIn), 'd MMM')} – {format(new Date(b.checkOut), 'd MMM')}
                    <p className="text-[10px] text-white/40">in {inDays} day{inDays > 1 ? 's' : ''}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold text-white">{formatMoney(b.payout, currency)}</TableCell>
                  <TableCell>
                    <Pill className={b.status === 'confirmed' ? paymentStyles.paid : paymentStyles.pending}>{b.status}</Pill>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-white/60 hover:bg-white/10 hover:text-white">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Eye className="mr-2 h-4 w-4" /> View booking
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <CalendarCheck className="mr-2 h-4 w-4" /> Confirm arrival details
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </motion.section>
  );
}

/* ---------------- Booking trend ---------------- */

function BookingTrend() {
  const [period, setPeriod] = useState<TrendPeriod>('6m');
  const { data, isLoading } = useSupplierTrend(period);
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const totals = (data ?? []).reduce((acc, p) => ({ bookings: acc.bookings + p.bookings, payout: acc.payout + p.payout }), {
    bookings: 0,
    payout: 0,
  });

  return (
    <motion.section {...fadeUp(0.55)} className={cn(glass, 'flex flex-col p-5 lg:col-span-2 lg:p-6')}>
      <SectionHeader
        icon={LineChartIcon}
        title="Booking trend"
        subtitle="Bookings and your payout by check-in month"
        action={
          <Select value={period} onValueChange={(v) => setPeriod(v as TrendPeriod)}>
            <SelectTrigger className="h-8 w-[130px] rounded-lg border-white/10 bg-white/5 text-xs text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3m">Last 3 months</SelectItem>
              <SelectItem value="6m">Last 6 months</SelectItem>
              <SelectItem value="12m">Last 12 months</SelectItem>
            </SelectContent>
          </Select>
        }
      />
      <div className="mb-3 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-white/[0.04] px-3 py-2 ring-1 ring-white/10">
          <p className="text-[10px] uppercase tracking-wider text-white/40">Bookings</p>
          <p className="text-lg font-bold text-white">{isLoading ? '—' : totals.bookings}</p>
        </div>
        <div className="rounded-xl bg-white/[0.04] px-3 py-2 ring-1 ring-white/10">
          <p className="text-[10px] uppercase tracking-wider text-white/40">Your payout</p>
          <p className="text-lg font-bold text-white">{isLoading ? '—' : formatMoney(totals.payout, currency)}</p>
        </div>
      </div>
      <div className="min-h-[240px] flex-1">
        {isLoading ? (
          <Skeleton className="h-full min-h-[240px] w-full rounded-xl bg-white/5" />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart data={data} margin={{ top: 5, right: 0, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="supplierBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(158, 70%, 50%)" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="hsl(170, 70%, 35%)" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="month" stroke="rgba(255,255,255,0.4)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" stroke="rgba(255,255,255,0.4)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="rgba(255,255,255,0.4)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                contentStyle={{
                  backgroundColor: 'hsl(165, 30%, 9%)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  color: 'white',
                  fontSize: 12,
                }}
                formatter={(value: number, name: string) => (name === 'Your payout' ? formatMoney(value, currency) : value)}
              />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }} />
              <Bar yAxisId="left" dataKey="bookings" name="Bookings count" fill="url(#supplierBar)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="payout"
                name="Your payout"
                stroke="hsl(210, 90%, 65%)"
                strokeWidth={2.5}
                dot={{ r: 3, fill: 'hsl(210, 90%, 65%)', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.section>
  );
}

/* ---------------- Page ---------------- */

const countGuests = (list: SupplierBooking[]) => list.reduce((sum, b) => sum + b.guests, 0);

export default function SupplierDashboard() {
  const { data: stats, isLoading: statsLoading } = useSupplierStats();
  const { data: bookings, isLoading: bookingsLoading } = useSupplierBookings();
  const { today, groups } = useBookingTracker(bookings);

  return (
    <SupplierLayout>
      <div className="mx-auto max-w-[1600px] space-y-6">
        <Hero
          inHouse={countGuests(groups.inHouse)}
          arriving={countGuests(groups.arriving)}
          leaving={countGuests(groups.leaving)}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard
            index={0}
            icon={Building2}
            accent="emerald"
            label="Total properties"
            hint="Live in portfolio"
            value={stats?.totalProperties}
            trend={`+${stats?.newPropertiesThisMonth ?? 0} this month`}
            href="/supplier/properties"
            loading={statsLoading}
          />
          <StatCard
            index={1}
            icon={CalendarClock}
            accent="sky"
            label="Upcoming bookings"
            hint="Next 14 days"
            value={stats?.upcomingBookings14d}
            trend={`+${stats?.upcomingDelta ?? 0}% vs last period`}
            href="/supplier/bookings"
            loading={statsLoading}
          />
          <StatCard
            index={2}
            icon={CalendarCheck}
            accent="amber"
            label="Total bookings"
            hint="Lifetime bookings"
            value={stats?.totalBookings}
            trend={`+${stats?.totalBookingsDelta ?? 0}% this year`}
            href="/supplier/bookings"
            loading={statsLoading}
          />
        </div>

        <motion.section {...fadeUp(0.3)} className={cn(glass, 'p-5 lg:p-6')}>
          <SectionHeader
            icon={Users}
            title="Today's guest movement"
            subtitle={`Arrivals and departures scheduled for ${format(today, 'd MMM yyyy')}`}
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <MovementPanel kind="arrivals" count={countGuests(groups.arriving)} guests={groups.arriving} loading={bookingsLoading} />
            <MovementPanel kind="departures" count={countGuests(groups.leaving)} guests={groups.leaving} loading={bookingsLoading} />
          </div>
        </motion.section>

        <BookingTracker />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <UpcomingBookings />
          <BookingTrend />
        </div>
      </div>
    </SupplierLayout>
  );
}
