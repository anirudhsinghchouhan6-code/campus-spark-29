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
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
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

const card = 'rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]';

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

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('');

const tone = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
};

const paymentStyles: Record<PaymentStatus, string> = {
  paid: tone.emerald,
  pending: tone.amber,
  partial: tone.sky,
  refunded: tone.rose,
};

function Pill({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset',
        className,
      )}
    >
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
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-sans text-base font-semibold text-slate-900">{title}</h2>
            {badge}
          </div>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

function EmptyState({ icon: Icon = Inbox, title, subtitle }: { icon?: LucideIcon; title: string; subtitle: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 ring-1 ring-slate-200">
        <Icon className="h-5 w-5 text-slate-400" />
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-800">{title}</p>
      <p className="text-xs text-slate-500">{subtitle}</p>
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
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#11523f] via-[#0d4334] to-[#08281f] p-6 text-white shadow-xl shadow-emerald-950/15 lg:p-8"
    >
      <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-teal-300/10 blur-3xl" />
      <svg className="pointer-events-none absolute inset-y-0 right-0 h-full w-1/2 opacity-[0.08]" viewBox="0 0 400 200" preserveAspectRatio="none">
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M0 ${160 - i * 25} Q 100 ${110 - i * 25} 200 ${140 - i * 25} T 400 ${100 - i * 25}`} fill="none" stroke="white" strokeWidth="1.5" />
        ))}
      </svg>

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-100">
            <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" />
            Verified Supplier Partner
            {profile && <span className="text-emerald-200/70">· #{profile.partnerId}</span>}
          </span>
          <p className="mt-4 text-sm text-emerald-50/80">{greeting(now)},</p>
          {isLoading ? (
            <Skeleton className="mt-1 h-9 w-56 bg-white/15" />
          ) : (
            <h1 className="font-sans text-3xl font-bold tracking-tight lg:text-4xl">{profile?.companyName}</h1>
          )}
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-50/70">
            Here is your live performance snapshot: property occupancy, guest arrivals, and real-time revenue
            synchronised with CRM.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild className="rounded-xl bg-emerald-500 font-semibold text-white shadow-lg shadow-emerald-950/30 hover:bg-emerald-400">
              <Link to="/supplier/properties">
                <Plus className="mr-1.5 h-4 w-4" /> Add Property
              </Link>
            </Button>
            <Button asChild className="rounded-xl bg-white font-semibold text-slate-800 hover:bg-emerald-50">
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
          className="w-full rounded-2xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-md sm:w-64"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-50/80">
            <CalendarDays className="h-3.5 w-3.5" />
            {format(now, 'EEEE, d MMM yyyy')}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/20 ring-1 ring-emerald-300/30">
              <Home className="h-5 w-5 text-emerald-200" />
            </div>
            <div>
              <p className="text-3xl font-bold leading-none">{inHouse}</p>
              <p className="mt-1 text-xs font-medium text-emerald-50/80">Guests in house</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-center text-[11px]">
            <div className="rounded-lg bg-white/10 py-1.5">
              <span className="font-semibold">{arriving}</span>
              <span className="text-emerald-50/70"> arriving</span>
            </div>
            <div className="rounded-lg bg-white/10 py-1.5">
              <span className="font-semibold">{leaving}</span>
              <span className="text-emerald-50/70"> leaving</span>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}

/* ---------------- Stat cards ---------------- */

const statAccents = {
  emerald: { icon: 'bg-emerald-500 shadow-emerald-500/30', arrow: 'bg-emerald-50 text-emerald-600', trend: 'text-emerald-600' },
  blue: { icon: 'bg-blue-500 shadow-blue-500/30', arrow: 'bg-blue-50 text-blue-600', trend: 'text-blue-600' },
  amber: { icon: 'bg-amber-500 shadow-amber-500/30', arrow: 'bg-amber-50 text-amber-600', trend: 'text-amber-600' },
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
      <Link to={href} className={cn(card, 'group flex items-center gap-4 p-5 transition-shadow hover:shadow-lg')}>
        <div className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-lg', a.icon)}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          {loading ? (
            <Skeleton className="h-7 w-14" />
          ) : (
            <p className="text-2xl font-bold leading-tight tracking-tight text-slate-900">{value}</p>
          )}
          <p className="text-sm font-medium text-slate-700">{label}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
            <TrendingUp className={cn('h-3 w-3', a.trend)} />
            <span className={cn('font-semibold', a.trend)}>{trend}</span> · {hint}
          </p>
        </div>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5', a.arrow)}>
          <ArrowRight className="h-4 w-4" />
        </span>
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
        isArrival ? 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-white' : 'border-amber-200 bg-gradient-to-br from-amber-50 to-white',
      )}
    >
      <Users
        className={cn('pointer-events-none absolute -bottom-3 right-3 h-24 w-24', isArrival ? 'text-emerald-500/10' : 'text-amber-500/10')}
      />
      <div className="relative flex items-start justify-between">
        <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', isArrival ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600')}>
          <Icon className="h-4 w-4" />
        </div>
        <Pill className={cn('normal-case', isArrival ? tone.emerald : tone.amber)}>{isArrival ? 'Check-in' : 'Check-out'}</Pill>
      </div>
      <p className="relative mt-4 text-sm font-medium text-slate-700">{isArrival ? 'Arrivals today' : 'Departures today'}</p>
      <div className="relative flex items-end gap-4">
        {loading ? <Skeleton className="mt-1 h-10 w-12" /> : <p className="text-4xl font-bold text-slate-900">{count}</p>}
        <div className="mb-1.5 flex -space-x-2">
          {guests.slice(0, 4).map((g) => (
            <span
              key={g.id}
              title={g.guestName}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[10px] font-semibold',
                isArrival ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700',
              )}
            >
              {initialsOf(g.guestName)}
            </span>
          ))}
        </div>
      </div>
      <Link
        to="/supplier/bookings"
        className={cn('relative mt-2 inline-flex items-center gap-1 text-xs font-semibold hover:underline', isArrival ? 'text-emerald-600' : 'text-amber-600')}
      >
        {isArrival ? 'Guests checking in' : 'Guests checking out'} <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

/* ---------------- Booking tracker ---------------- */

type TileColor = 'emerald' | 'sky' | 'amber' | 'rose' | 'blue' | 'violet';

const trackerTiles: { key: TrackerKey; label: string; tab: string; icon: LucideIcon; color: TileColor }[] = [
  { key: 'inHouse', label: 'In house now', tab: 'Ongoing', icon: Home, color: 'emerald' },
  { key: 'arriving', label: 'Arriving today', tab: 'Arriving today', icon: LogIn, color: 'sky' },
  { key: 'leaving', label: 'Leaving today', tab: 'Leaving today', icon: LogOut, color: 'amber' },
  { key: 'ending7', label: 'Ending ≤ 7 days', tab: 'Ending ≤ 7 days', icon: TimerReset, color: 'rose' },
  { key: 'upcoming', label: 'Upcoming', tab: 'Upcoming', icon: CalendarClock, color: 'blue' },
  { key: 'extended', label: 'Extended stays', tab: 'Extended', icon: Repeat, color: 'violet' },
];

const tileColors: Record<TileColor, { active: string; text: string; bar: string }> = {
  emerald: { active: 'border-emerald-500 ring-emerald-500/15', text: 'text-emerald-600', bar: 'bg-emerald-500' },
  sky: { active: 'border-sky-500 ring-sky-500/15', text: 'text-sky-600', bar: 'bg-sky-500' },
  amber: { active: 'border-amber-500 ring-amber-500/15', text: 'text-amber-600', bar: 'bg-amber-500' },
  rose: { active: 'border-rose-500 ring-rose-500/15', text: 'text-rose-600', bar: 'bg-rose-500' },
  blue: { active: 'border-blue-500 ring-blue-500/15', text: 'text-blue-600', bar: 'bg-blue-500' },
  violet: { active: 'border-violet-500 ring-violet-500/15', text: 'text-violet-600', bar: 'bg-violet-500' },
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
  return (
    !q ||
    [b.reference, b.guestName, b.propertyName, b.propertyCity, b.propertyPostcode].some((v) => v.toLowerCase().includes(q))
  );
}

const trackerColumns = ['Booking', 'Guest', 'Property', 'Check-in', 'Check-out', 'Stay', 'Extensions', 'Your payout', 'Payment'];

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
    <motion.section id="booking-tracker" {...fadeUp(0.35)} className={cn(card, 'scroll-mt-20 p-5 lg:p-6')}>
      <SectionHeader
        icon={Radio}
        title="Booking tracker"
        subtitle={`Who is staying now and who arrives next · based on ${format(today, 'dd/MM/yyyy')} · your properties only`}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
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
                'relative overflow-hidden rounded-xl border bg-white p-4 text-left transition-all',
                isActive ? cn('ring-4 shadow-md', c.active) : 'border-slate-200 hover:border-slate-300 hover:shadow-sm',
              )}
            >
              <span className={cn('absolute inset-y-0 left-0 w-1', c.bar, isActive ? 'opacity-100' : 'opacity-60')} />
              <div className="flex items-center justify-between">
                <p className={cn('text-[10px] font-bold uppercase tracking-wider', c.text)}>{tile.label}</p>
                <tile.icon className={cn('h-3.5 w-3.5', c.text)} />
              </div>
              {isLoading ? <Skeleton className="mt-2 h-7 w-10" /> : <p className="mt-1 text-2xl font-bold text-slate-900">{list.length}</p>}
              <p className="mt-1 truncate text-[11px] text-slate-500">{isLoading ? '—' : tileCaption(tile.key, list, today, currency)}</p>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={active} onValueChange={(v) => setActive(v as TrackerKey)}>
          <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {trackerTiles.map((tile) => (
              <TabsTrigger
                key={tile.key}
                value={tile.key}
                className="rounded-lg px-3 py-1.5 text-xs text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
              >
                {tile.tab}
                <span className="ml-1.5 rounded-full bg-slate-200/80 px-1.5 text-[10px] font-semibold text-slate-700">{groups[tile.key].length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <div className="relative w-full lg:w-64">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Booking, guest, property"
              className="h-9 rounded-xl border-slate-200 pl-8 text-xs placeholder:text-slate-400 focus-visible:ring-emerald-500/40"
            />
          </div>
          <Pill className={cn('whitespace-nowrap normal-case', tone.amber)}>{rows.length} bookings</Pill>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
        <Table>
          <TableHeader>
            <TableRow className="border-0 bg-[#0d3b2f] hover:bg-[#0d3b2f]">
              {trackerColumns.map((h) => (
                <TableHead key={h} className="h-10 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-white/90">
                  {h}
                  {h === 'Your payout' && <span className="ml-1 normal-case tracking-normal text-white/50">(excl. vat)</span>}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(4)].map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {trackerColumns.map((h) => (
                    <TableCell key={h}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={trackerColumns.length}>
                  <EmptyState icon={CalendarDays} title="No bookings in this view" subtitle="Try another tab or clear the search." />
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
                    className="border-b border-slate-100 text-slate-700 transition-colors last:border-0 hover:bg-emerald-50/40"
                  >
                    <TableCell className="font-mono text-xs font-semibold text-emerald-700">{b.reference}</TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">{b.guestName}</p>
                      <p className="text-[11px] text-slate-500">
                        {b.guests} guest{b.guests > 1 ? 's' : ''}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="whitespace-nowrap text-slate-900">{b.propertyName}</p>
                      <p className="text-[11px] text-slate-500">
                        {b.propertyCity} · {b.propertyPostcode}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{format(new Date(b.checkIn), 'd MMM yyyy')}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{format(new Date(b.checkOut), 'd MMM yyyy')}</TableCell>
                    <TableCell className="min-w-[110px] text-xs">
                      <span className="font-medium text-slate-800">{nights} nights</span>
                      {elapsed > 0 && <span className="text-slate-500"> · {elapsed} done</span>}
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(elapsed / nights) * 100}%` }} />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {b.extensionNights > 0 ? (
                        <Pill className={cn('normal-case', tone.violet)}>+{b.extensionNights} nights</Pill>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-semibold text-slate-900">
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
    <motion.section {...fadeUp(0.45)} className={cn(card, 'p-5 lg:col-span-3 lg:p-6')}>
      <SectionHeader
        icon={CalendarPlus}
        title="Upcoming bookings"
        subtitle="Nearest upcoming guest reservations"
        badge={<Pill className={cn('normal-case', tone.blue)}>Next 14 days</Pill>}
        action={
          <Link to="/supplier/bookings" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline">
            View all <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />
      <Table className="[&_td]:px-3 [&_th]:px-3">
        <TableHeader>
          <TableRow className="border-slate-200 bg-slate-50 hover:bg-slate-50">
            {['Guest', 'Property', 'Dates', 'Your amount', 'Status', 'Actions'].map((h) => (
              <TableHead
                key={h}
                className={cn('h-9 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-slate-500', h === 'Actions' && 'text-right')}
              >
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            [...Array(4)].map((_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                <TableCell colSpan={6}>
                  <Skeleton className="h-8 w-full" />
                </TableCell>
              </TableRow>
            ))
          ) : upcoming.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={6}>
                <EmptyState icon={CalendarDays} title="No upcoming bookings" subtitle="New reservations will appear here." />
              </TableCell>
            </TableRow>
          ) : (
            upcoming.map((b) => {
              const inDays = differenceInCalendarDays(new Date(b.checkIn), today);
              return (
                <TableRow key={b.id} className="border-slate-100 text-slate-700 hover:bg-emerald-50/40">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700">
                        {initialsOf(b.guestName)}
                      </span>
                      <div>
                        <p className="whitespace-nowrap font-medium text-slate-900">{b.guestName}</p>
                        <p className="font-mono text-[10px] text-slate-500">{b.reference}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{b.propertyName}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {format(new Date(b.checkIn), 'd MMM')} – {format(new Date(b.checkOut), 'd MMM')}
                    <p className="text-[10px] text-slate-500">
                      in {inDays} day{inDays > 1 ? 's' : ''}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold text-slate-900">{formatMoney(b.payout, currency)}</TableCell>
                  <TableCell>
                    <Pill className={b.status === 'confirmed' ? tone.emerald : tone.amber}>{b.status}</Pill>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:bg-slate-100">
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
    <motion.section {...fadeUp(0.55)} className={cn(card, 'flex flex-col p-5 lg:col-span-2 lg:p-6')}>
      <SectionHeader
        icon={LineChartIcon}
        title="Booking trend"
        subtitle="Bookings and your payout by check-in month"
        action={
          <Select value={period} onValueChange={(v) => setPeriod(v as TrendPeriod)}>
            <SelectTrigger className="h-8 w-[130px] rounded-lg border-slate-200 text-xs">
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
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Bookings count
          </p>
          <p className="text-lg font-bold text-slate-900">{isLoading ? '—' : totals.bookings}</p>
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-700">
            <span className="h-2 w-2 rounded-full bg-blue-500" /> Your payout (£)
          </p>
          <p className="text-lg font-bold text-slate-900">{isLoading ? '—' : formatMoney(totals.payout, currency)}</p>
        </div>
      </div>
      <div className="min-h-[240px] flex-1">
        {isLoading ? (
          <Skeleton className="h-full min-h-[240px] w-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart data={data} margin={{ top: 5, right: 0, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="supplierPayout" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(16,185,129,0.06)' }}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 10px 30px -10px rgba(15,23,42,0.2)',
                  fontSize: 12,
                }}
                formatter={(value: number, name: string) => (name === 'Your payout' ? formatMoney(value, currency) : value)}
              />
              <Bar yAxisId="left" dataKey="bookings" name="Bookings count" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={22} />
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="payout"
                name="Your payout"
                stroke="#3b82f6"
                strokeWidth={2.5}
                fill="url(#supplierPayout)"
                dot={{ r: 3, fill: '#3b82f6', strokeWidth: 0 }}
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
        <Hero inHouse={countGuests(groups.inHouse)} arriving={countGuests(groups.arriving)} leaving={countGuests(groups.leaving)} />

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
            accent="blue"
            label="Upcoming bookings"
            hint="Next 14 days"
            value={stats?.upcomingBookings14d}
            trend={`+${stats?.upcomingDelta ?? 0}%`}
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
            trend={`+${stats?.totalBookingsDelta ?? 0}%`}
            href="/supplier/bookings"
            loading={statsLoading}
          />
        </div>

        <motion.section {...fadeUp(0.3)} className={cn(card, 'p-5 lg:p-6')}>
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
