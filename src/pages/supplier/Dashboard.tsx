import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { addDays, differenceInCalendarDays, format } from 'date-fns';
import {
  ArrowRight,
  ArrowUp,
  Bath,
  BadgeCheck,
  BedDouble,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarX2,
  Check,
  ChevronDown,
  Eye,
  Filter,
  Home,
  LayoutGrid,
  LineChart as LineChartIcon,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Repeat,
  Search,
  Star,
  TimerReset,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SupplierLayout } from '@/components/supplier/SupplierLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import heroImage from '@/assets/supplier/hero.jpg';
import {
  TRACKER_FILTERS,
  formatMoney,
  nightsBetween,
  useBookingTracker,
  useSupplierBookings,
  useSupplierProfile,
  useSupplierProperties,
  useSupplierStats,
  useSupplierTrend,
  type PaymentStatus,
  type PropertyStatus,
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

const tone = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const paymentStyles: Record<PaymentStatus, string> = {
  paid: tone.emerald,
  pending: tone.amber,
  partial: tone.sky,
  refunded: tone.rose,
};

const periodLabels: Record<TrendPeriod, string> = { '3m': 'Last 3 months', '6m': 'Last 6 months', '12m': 'Last 12 months' };

function Pill({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset', className)}>
      {children}
    </span>
  );
}

function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
      </span>
      Live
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
  subtitle?: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Icon className="h-[18px] w-[18px]" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-sans text-base font-semibold text-slate-900">{title}</h2>
            {badge}
          </div>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function PeriodSelect({ value, onChange }: { value: TrendPeriod; onChange: (p: TrendPeriod) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as TrendPeriod)}>
      <SelectTrigger className="h-8 w-[130px] rounded-full border-slate-200 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(periodLabels) as TrendPeriod[]).map((p) => (
          <SelectItem key={p} value={p}>
            {periodLabels[p]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Sparkline({ values, color, className }: { values: number[]; color: string; className?: string }) {
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - (v / max) * 24}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={cn('h-8 w-20', className)}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---------------- Hero ---------------- */

function Hero({ inHouse, arriving, leaving }: { inHouse: number; arriving: number; leaving: number }) {
  const { data: profile, isLoading } = useSupplierProfile();
  const now = new Date();

  return (
    <motion.section {...fadeUp(0)} className="relative overflow-hidden rounded-3xl bg-[#0b3d2f] text-white shadow-xl shadow-emerald-950/15">
      <img src={heroImage} alt="" className="absolute inset-y-0 right-0 h-full w-full object-cover md:w-[62%]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0b3d2f] via-[#0b3d2f]/95 to-[#0b3d2f]/40 md:via-[#0b3d2f] md:via-45% md:to-transparent" />
      <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />

      <div className="relative flex flex-col gap-6 p-6 lg:flex-row lg:items-start lg:justify-between lg:p-8">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-100">
            <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" />
            Verified Supplier Partner
            {profile && <span className="text-emerald-200/70">· #{profile.partnerId}</span>}
          </span>
          <p className="mt-4 text-sm text-emerald-50/80">{greeting(now)},</p>
          {isLoading ? (
            <Skeleton className="mt-1 h-9 w-56 bg-white/15" />
          ) : (
            <h1 className="font-sans text-3xl font-extrabold tracking-tight lg:text-4xl">
              {profile?.companyName}
            </h1>
          )}
          <p className="mt-2 max-w-md text-sm leading-relaxed text-emerald-50/75">
            Here is your live performance snapshot: property occupancy, guest arrivals, and real-time revenue synchronised with
            CRM.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild className="rounded-full border border-emerald-300/40 bg-emerald-500/90 px-5 font-semibold text-white hover:bg-emerald-400">
              <Link to="/supplier/properties">
                <Plus className="mr-1.5 h-4 w-4" /> Add Property
              </Link>
            </Button>
            <Button asChild className="rounded-full bg-white px-5 font-semibold text-slate-800 hover:bg-emerald-50">
              <Link to="/supplier/bookings">
                <CalendarDays className="mr-1.5 h-4 w-4" /> View Bookings <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.25 }}
          className="w-full rounded-2xl border border-white/15 bg-[#0b3d2f]/70 p-4 backdrop-blur-md sm:w-60"
        >
          <p className="text-[11px] font-semibold text-emerald-50/85">{format(now, 'EEEE, d MMM yyyy')}</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500">
              <Home className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold leading-none">{inHouse}</p>
              <p className="mt-1 text-xs font-medium text-emerald-50/80">Guests in house</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3 border-t border-white/10 pt-3 text-[11px] text-emerald-50/75">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <b className="font-semibold text-white">{arriving}</b> arriving
            </span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <b className="font-semibold text-white">{leaving}</b> leaving today
            </span>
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
          {loading ? <Skeleton className="h-7 w-14" /> : <p className="text-2xl font-bold leading-tight tracking-tight text-slate-900">{value}</p>}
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

/* ---------------- Property portfolio ---------------- */

function PropertyPortfolio() {
  const { data: properties, isLoading } = useSupplierProperties();
  const [status, setStatus] = useState<'all' | PropertyStatus>('all');
  const list = (properties ?? []).filter((p) => status === 'all' || p.status === status).slice(0, 5);

  return (
    <motion.section {...fadeUp(0.3)} className={cn(card, 'p-5 lg:p-6')}>
      <SectionHeader
        icon={Home}
        title="Property Portfolio Status"
        subtitle={properties ? `${properties.filter((p) => p.status === 'active').length} of ${properties.length} listings live` : undefined}
        action={
          <div className="flex items-center gap-3">
            <Link to="/supplier/properties" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline">
              View all properties <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Select value={status} onValueChange={(v) => setStatus(v as 'all' | PropertyStatus)}>
              <SelectTrigger className="h-8 w-[130px] rounded-full border-slate-200 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All properties</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {isLoading
          ? [...Array(5)].map((_, i) => <Skeleton key={i} className="h-60 rounded-xl" />)
          : list.map((p, i) => (
              <motion.article
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + i * 0.06 }}
                whileHover={{ y: -4 }}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-lg"
              >
                <div className="relative h-36 overflow-hidden">
                  <img src={p.image} alt={p.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span
                    className={cn(
                      'absolute right-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow',
                      p.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500',
                    )}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    {p.status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="p-3">
                  <h3 className="truncate text-sm font-semibold text-slate-900">{p.name}</h3>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    <MapPin className="h-3 w-3" /> {p.city}, {p.postcode}
                  </p>
                  <div className="mt-2.5 flex items-center gap-3 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-400" /> {p.maxGuests} Guests
                    </span>
                    <span className="flex items-center gap-1">
                      <BedDouble className="h-3.5 w-3.5 text-slate-400" /> {p.beds} Beds
                    </span>
                    <span className="flex items-center gap-1">
                      <Bath className="h-3.5 w-3.5 text-slate-400" /> {p.baths} Baths
                    </span>
                  </div>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="mt-3 h-8 w-full rounded-lg border-emerald-200 bg-emerald-50/60 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
                  >
                    <Link to="/supplier/properties">
                      Manage listing <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </motion.article>
            ))}
      </div>
    </motion.section>
  );
}

/* ---------------- Booking dispatch matrix ---------------- */

type TileColor = 'emerald' | 'blue' | 'orange' | 'violet' | 'teal' | 'sky' | 'green';

const matrixTiles: { key: TrackerKey; label: string; tab: string; icon: LucideIcon; color: TileColor }[] = [
  { key: 'all', label: 'All bookings', tab: 'All stays', icon: LayoutGrid, color: 'emerald' },
  { key: 'inHouse', label: 'In house now', tab: 'In house', icon: Home, color: 'blue' },
  { key: 'arriving', label: 'Arriving today', tab: 'Arriving today', icon: LogIn, color: 'orange' },
  { key: 'leaving', label: 'Leaving today', tab: 'Leaving today', icon: LogOut, color: 'violet' },
  { key: 'ending7', label: 'Ending ≤ 7 days', tab: 'Ending ≤ 7 days', icon: TimerReset, color: 'teal' },
  { key: 'upcoming', label: 'Upcoming', tab: 'Upcoming', icon: CalendarClock, color: 'sky' },
  { key: 'extended', label: 'Stay extensions', tab: 'Extensions', icon: Repeat, color: 'green' },
];

const tileColors: Record<TileColor, { icon: string; active: string; stroke: string }> = {
  emerald: { icon: 'bg-emerald-50 text-emerald-600', active: 'border-emerald-400 bg-emerald-50/50', stroke: '#10b981' },
  blue: { icon: 'bg-blue-50 text-blue-600', active: 'border-blue-400 bg-blue-50/50', stroke: '#3b82f6' },
  orange: { icon: 'bg-orange-50 text-orange-600', active: 'border-orange-400 bg-orange-50/50', stroke: '#f97316' },
  violet: { icon: 'bg-violet-50 text-violet-600', active: 'border-violet-400 bg-violet-50/50', stroke: '#8b5cf6' },
  teal: { icon: 'bg-teal-50 text-teal-600', active: 'border-teal-400 bg-teal-50/50', stroke: '#14b8a6' },
  sky: { icon: 'bg-sky-50 text-sky-600', active: 'border-sky-400 bg-sky-50/50', stroke: '#0ea5e9' },
  green: { icon: 'bg-green-50 text-green-600', active: 'border-green-400 bg-green-50/50', stroke: '#22c55e' },
};

function matchesQuery(b: SupplierBooking, query: string) {
  const q = query.trim().toLowerCase();
  return !q || [b.reference, b.guestName, b.propertyName, b.propertyCity, b.propertyPostcode].some((v) => v.toLowerCase().includes(q));
}

function stayStatus(b: SupplierBooking, today: Date) {
  const nights = nightsBetween(b.checkIn, b.checkOut);
  const elapsed = Math.min(Math.max(differenceInCalendarDays(today, new Date(b.checkIn)), 0), nights);
  const startsIn = differenceInCalendarDays(new Date(b.checkIn), today);
  if (startsIn > 0) return { label: `Starts in ${startsIn} day${startsIn > 1 ? 's' : ''}`, className: 'text-sky-600', nights, elapsed, bar: 'bg-sky-400' };
  if (elapsed >= nights) return { label: 'Checked out', className: 'text-slate-500', nights, elapsed, bar: 'bg-slate-400' };
  if (startsIn === 0) return { label: 'Arriving today', className: 'text-orange-600', nights, elapsed, bar: 'bg-orange-400' };
  return { label: `In house · ${elapsed}/${nights} nights`, className: 'text-emerald-600', nights, elapsed, bar: 'bg-emerald-500' };
}

const matrixColumns = ['Booking ref', 'Guest', 'Property & location', 'Check-in', 'Check-out', 'Stay status & progress', 'Extensions', 'Your payout', 'Settlement', 'Action'];

function BookingMatrix() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const { today, groups } = useBookingTracker(bookings);
  const [active, setActive] = useState<TrackerKey>('inHouse');
  const [payment, setPayment] = useState<'all' | PaymentStatus>('all');
  const [selected, setSelected] = useState<SupplierBooking | null>(null);
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);

  const rows = useMemo(
    () => groups[active].filter((b) => matchesQuery(b, query) && (payment === 'all' || b.paymentStatus === payment)),
    [groups, active, query, payment],
  );

  // Last 7 days of each bucket, re-evaluated per day, for the tile sparklines.
  const sparks = useMemo(() => {
    const list = (bookings ?? []).filter((b) => b.status !== 'cancelled');
    return Object.fromEntries(
      matrixTiles.map((t) => [
        t.key,
        Array.from({ length: 7 }, (_, i) => list.filter((b) => TRACKER_FILTERS[t.key](b, addDays(today, i - 6))).length),
      ]),
    ) as Record<TrackerKey, number[]>;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings]);

  // Top-bar search lands here via ?q=: jump to the first tab that has a match.
  useEffect(() => {
    setQuery(urlQuery);
    if (!urlQuery || !bookings) return;
    setPayment('all');
    const tab = matrixTiles.find((t) => groups[t.key].some((b) => matchesQuery(b, urlQuery)));
    if (tab) setActive(tab.key);
    document.getElementById('booking-tracker')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery, bookings]);

  const total = groups.all.length || 1;

  return (
    <motion.section id="booking-tracker" {...fadeUp(0.4)} className={cn(card, 'scroll-mt-20 p-5 lg:p-6')}>
      <SectionHeader
        icon={CalendarCheck}
        title="Booking Dispatch Matrix"
        subtitle="Track all your bookings, stay updates and payouts in one place."
        badge={<LiveBadge />}
        action={
          <Button asChild variant="outline" size="sm" className="h-8 rounded-full border-slate-300 text-xs font-semibold">
            <Link to="/supplier/bookings">
              View all bookings <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {matrixTiles.map((tile, i) => {
          const c = tileColors[tile.color];
          const isActive = active === tile.key;
          const count = groups[tile.key].length;
          return (
            <motion.button
              key={tile.key}
              type="button"
              onClick={() => setActive(tile.key)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 + i * 0.04 }}
              whileHover={{ y: -2 }}
              className={cn(
                'relative overflow-hidden rounded-xl border p-3.5 text-left transition-all',
                isActive ? cn('border-2 shadow-md', c.active) : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm',
              )}
            >
              <div className="flex items-center gap-2">
                <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg', c.icon)}>
                  <tile.icon className="h-3.5 w-3.5" />
                </span>
                <p className="truncate text-xs font-semibold text-slate-700">{tile.label}</p>
              </div>
              {isLoading ? <Skeleton className="mt-3 h-7 w-10" /> : <p className="mt-2.5 text-2xl font-bold text-slate-900">{count}</p>}
              <p className="mt-0.5 flex items-center gap-0.5 text-[11px] font-medium text-slate-500">
                <ArrowUp className="h-3 w-3" style={{ color: c.stroke }} />
                {tile.key === 'all' ? '+12% vs last month' : `${Math.round((count / total) * 100)}% of stays`}
              </p>
              {sparks[tile.key] && <Sparkline values={sparks[tile.key]} color={c.stroke} className="absolute bottom-2 right-2 opacity-70" />}
            </motion.button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1 rounded-full bg-slate-100 p-1">
          {matrixTiles.map((tile) => {
            const isActive = active === tile.key;
            return (
              <button
                key={tile.key}
                type="button"
                onClick={() => setActive(tile.key)}
                className={cn(
                  'relative rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                  isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {isActive && (
                  <motion.span layoutId="matrix-tab" className="absolute inset-0 rounded-full bg-[#0b3d2f]" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
                )}
                <span className="relative">
                  {tile.tab}
                  <span className={cn('ml-1.5 rounded-full px-1.5 text-[10px] font-semibold', isActive ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600')}>
                    {groups[tile.key].length}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full lg:w-60">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bookings..."
              className="h-9 rounded-full border-slate-200 pl-8 text-xs placeholder:text-slate-400 focus-visible:ring-emerald-500/40"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className={cn('h-9 rounded-full border-slate-200 text-xs', payment !== 'all' && 'border-emerald-300 bg-emerald-50 text-emerald-700')}>
                <Filter className="mr-1 h-3.5 w-3.5" /> {payment === 'all' ? 'Filter' : payment} <ChevronDown className="ml-1 h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuLabel className="text-xs">Settlement</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={payment} onValueChange={(v) => setPayment(v as 'all' | PaymentStatus)}>
                {(['all', 'paid', 'pending', 'partial', 'refunded'] as const).map((p) => (
                  <DropdownMenuRadioItem key={p} value={p} className="capitalize">
                    {p === 'all' ? 'All settlements' : p}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
        <Table>
          <TableHeader>
            <TableRow className="border-0 bg-[#0b3d2f] hover:bg-[#0b3d2f]">
              {matrixColumns.map((h) => (
                <TableHead key={h} className={cn('h-10 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-white/90', h === 'Action' && 'text-right')}>
                  {h}
                  {h === 'Your payout' && <span className="ml-1 normal-case tracking-normal text-white/50">(incl. tax)</span>}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(4)].map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {matrixColumns.map((h) => (
                    <TableCell key={h}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={matrixColumns.length}>
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 ring-1 ring-slate-200">
                      <CalendarX2 className="h-5 w-5 text-slate-400" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">No bookings matching this filter</p>
                    <p className="text-xs text-slate-500">Try another tab, clear the search or reset the filter.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((b, i) => {
                const s = stayStatus(b, today);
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
                      <p className="whitespace-nowrap font-medium text-slate-900">{b.guestName}</p>
                      <p className="text-[11px] text-slate-500">
                        {b.guests} guest{b.guests > 1 ? 's' : ''}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="whitespace-nowrap text-slate-900">{b.propertyName}</p>
                      <p className="flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3" /> {b.propertyCity} · {b.propertyPostcode}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{format(new Date(b.checkIn), 'd MMM yyyy')}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{format(new Date(b.checkOut), 'd MMM yyyy')}</TableCell>
                    <TableCell className="min-w-[150px] text-xs">
                      <span className={cn('font-semibold', s.className)}>{s.label}</span>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className={cn('h-full rounded-full', s.bar)} style={{ width: `${(s.elapsed / s.nights) * 100}%` }} />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {b.extensionNights > 0 ? (
                        <Pill className={cn('normal-case', tone.violet)}>+{b.extensionNights} nights</Pill>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-semibold text-slate-900">{formatMoney(b.payout + b.extensionPayout, currency)}</TableCell>
                    <TableCell>
                      <Pill className={paymentStyles[b.paymentStatus]}>{b.paymentStatus}</Pill>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:bg-slate-100">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setSelected(b)}>
                            <Eye className="mr-2 h-4 w-4" /> View booking
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <a href={`mailto:${b.guestEmail}?subject=${encodeURIComponent(`Your stay ${b.reference}`)}`}>
                              <MessageSquare className="mr-2 h-4 w-4" /> Message guest
                            </a>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </motion.tr>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      <BookingSheet booking={selected} currency={currency} today={today} onClose={() => setSelected(null)} />
    </motion.section>
  );
}

function BookingSheet({ booking, currency, today, onClose }: { booking: SupplierBooking | null; currency: string; today: Date; onClose: () => void }) {
  const s = booking && stayStatus(booking, today);
  const rows: [string, React.ReactNode][] = booking
    ? [
        ['Guest', `${booking.guestName} · ${booking.guests} guest${booking.guests > 1 ? 's' : ''}`],
        ['Email', booking.guestEmail],
        ['Property', `${booking.propertyName}, ${booking.propertyCity} ${booking.propertyPostcode}`],
        ['Check-in', format(new Date(booking.checkIn), 'EEE d MMM yyyy')],
        ['Check-out', format(new Date(booking.checkOut), 'EEE d MMM yyyy')],
        ['Booked on', format(new Date(booking.bookedAt), 'd MMM yyyy, HH:mm')],
        ['Extensions', booking.extensionNights ? `+${booking.extensionNights} nights (${formatMoney(booking.extensionPayout, currency)})` : 'None'],
        ['Your payout', formatMoney(booking.payout + booking.extensionPayout, currency)],
        ['Settlement', <Pill key="p" className={paymentStyles[booking.paymentStatus]}>{booking.paymentStatus}</Pill>],
      ]
    : [];
  return (
    <Sheet open={!!booking} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {booking && s && (
          <>
            <SheetHeader>
              <SheetTitle className="font-sans">Booking {booking.reference}</SheetTitle>
              <SheetDescription className={s.className}>{s.label}</SheetDescription>
            </SheetHeader>
            <dl className="mt-6 divide-y divide-slate-100 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <Button asChild className="mt-6 w-full bg-emerald-600 hover:bg-emerald-700">
              <a href={`mailto:${booking.guestEmail}?subject=${encodeURIComponent(`Your stay ${booking.reference}`)}`}>
                <MessageSquare className="mr-2 h-4 w-4" /> Message guest
              </a>
            </Button>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* ---------------- Insights row ---------------- */

const tooltipStyle = {
  backgroundColor: 'white',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  boxShadow: '0 10px 30px -10px rgba(15,23,42,0.2)',
  fontSize: 12,
};

function BookingPerformance() {
  const [period, setPeriod] = useState<TrendPeriod>('6m');
  const { data, isLoading } = useSupplierTrend(period);
  const first = data?.[0]?.bookings ?? 0;
  const last = data?.[data.length - 1]?.bookings ?? 0;
  const delta = first ? Math.round(((last - first) / first) * 100) : 0;

  return (
    <motion.section {...fadeUp(0.5)} className={cn(card, 'flex flex-col p-5 lg:col-span-6')}>
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <TrendingUp className="h-4 w-4 text-emerald-600" /> Booking Performance
          </h2>
          <p className="text-xs text-slate-500">Track your performance and stay trends.</p>
        </div>
        <div className="flex items-center gap-2">
          <Pill className={delta >= 0 ? tone.emerald : tone.rose}>
            {delta >= 0 ? '+' : ''}
            {delta}%
          </Pill>
          <PeriodSelect value={period} onChange={setPeriod} />
        </div>
      </div>
      <div className="h-[130px]">
        {isLoading ? (
          <Skeleton className="h-full w-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 6, left: 6, bottom: 0 }}>
              <defs>
                <linearGradient id="perfFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="bookings" name="Bookings" stroke="#10b981" strokeWidth={2.5} fill="url(#perfFill)" dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.section>
  );
}

function OccupancyCard({ rate, delta, loading }: { rate?: number; delta?: number; loading: boolean }) {
  const r = 26;
  const circ = 2 * Math.PI * r;
  return (
    <motion.section {...fadeUp(0.55)} className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 lg:col-span-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Building2 className="h-4 w-4 text-emerald-600" /> Occupancy Rate
      </h2>
      <div className="mt-4 flex items-center gap-4">
        <div className="relative h-16 w-16">
          <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
            <circle cx="32" cy="32" r={r} fill="none" stroke="#d1fae5" strokeWidth="7" />
            <motion.circle
              cx="32"
              cy="32"
              r={r}
              fill="none"
              stroke="#10b981"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circ}
              initial={{ strokeDashoffset: circ }}
              animate={{ strokeDashoffset: circ * (1 - (rate ?? 0) / 100) }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-900">{loading ? '—' : `${rate}%`}</span>
        </div>
        <div>
          <p className="flex items-center gap-0.5 text-sm font-semibold text-emerald-600">
            <ArrowUp className="h-3.5 w-3.5" /> +{delta ?? 0}%
          </p>
          <p className="text-xs text-slate-500">vs last month</p>
        </div>
      </div>
    </motion.section>
  );
}

function AverageStayCard({ nights, delta, loading }: { nights?: number; delta?: number; loading: boolean }) {
  return (
    <motion.section {...fadeUp(0.6)} className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100/60 p-5 lg:col-span-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500">
          <Star className="h-3 w-3 fill-white text-white" />
        </span>
        Average Stay
      </h2>
      <div className="mt-4">
        {loading ? <Skeleton className="h-8 w-28" /> : <p className="text-2xl font-extrabold text-amber-800">{nights} Nights</p>}
        <p className="flex items-center gap-0.5 text-xs font-semibold text-amber-600">
          <ArrowUp className="h-3 w-3" /> +{delta ?? 0}% vs last month
        </p>
      </div>
      <BedDouble className="pointer-events-none absolute bottom-3 right-4 h-10 w-10 text-amber-400/60" />
    </motion.section>
  );
}

function ReservationFeed() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const recent = [...(bookings ?? [])].sort((a, b) => b.bookedAt.localeCompare(a.bookedAt)).slice(0, 5);
  const avatarTones = ['bg-emerald-100 text-emerald-700', 'bg-blue-100 text-blue-700', 'bg-amber-100 text-amber-700', 'bg-violet-100 text-violet-700', 'bg-rose-100 text-rose-700'];

  return (
    <motion.section {...fadeUp(0.65)} className={cn(card, 'p-5 lg:col-span-6 xl:col-span-5')}>
      <SectionHeader
        icon={Home}
        title="Recent Reservation Feed"
        badge={<LiveBadge />}
        action={
          <Link to="/supplier/bookings" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />
      <Table className="[&_td]:px-2 [&_th]:px-2">
        <TableHeader>
          <TableRow className="border-slate-200 hover:bg-transparent">
            {['Guest', 'Property', 'Stay dates', 'Status'].map((h) => (
              <TableHead key={h} className={cn('h-8 text-[10px] font-semibold uppercase tracking-wider text-slate-500', h === 'Status' && 'text-right')}>
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading
            ? [...Array(5)].map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  <TableCell colSpan={4}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))
            : recent.map((b, i) => (
                <TableRow key={b.id} className="border-slate-100 text-slate-700 hover:bg-emerald-50/40">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold', avatarTones[i % avatarTones.length])}>
                        {b.guestName[0]}
                      </span>
                      <span className="whitespace-nowrap text-xs font-medium text-slate-900">{b.guestName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs">{b.propertyName}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {format(new Date(b.checkIn), 'd MMM')} – {format(new Date(b.checkOut), 'd MMM')}
                  </TableCell>
                  <TableCell className="text-right">
                    <Pill className={b.status === 'confirmed' ? tone.emerald : tone.amber}>
                      {b.status === 'confirmed' && <Check className="h-3 w-3" />}
                      {b.status}
                    </Pill>
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </motion.section>
  );
}

function PerformanceTrend() {
  const [period, setPeriod] = useState<TrendPeriod>('6m');
  const { data, isLoading } = useSupplierTrend(period);
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';

  return (
    <motion.section {...fadeUp(0.7)} className={cn(card, 'flex flex-col p-5 lg:col-span-6 xl:col-span-7')}>
      <SectionHeader icon={LineChartIcon} title="Performance Trend" subtitle="Bookings and your payout by check-in month" action={<PeriodSelect value={period} onChange={setPeriod} />} />
      <div className="min-h-[240px] flex-1">
        {isLoading ? (
          <Skeleton className="h-full min-h-[240px] w-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={data} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="trendBookings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="trendPayout" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Legend verticalAlign="top" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingBottom: 8 }} />
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value: number, name: string) => (name === 'Supplier payout (£)' ? formatMoney(value, currency) : value)} />
              <Area yAxisId="left" type="monotone" dataKey="bookings" name="Booking count" stroke="#10b981" strokeWidth={2.5} fill="url(#trendBookings)" dot={{ r: 3.5, fill: '#10b981', strokeWidth: 0 }} activeDot={{ r: 5 }} />
              <Area yAxisId="right" type="monotone" dataKey="payout" name="Supplier payout (£)" stroke="#3b82f6" strokeWidth={2.5} fill="url(#trendPayout)" dot={{ r: 3.5, fill: '#3b82f6', strokeWidth: 0 }} activeDot={{ r: 5 }} />
            </AreaChart>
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
  const { data: bookings } = useSupplierBookings();
  const { groups } = useBookingTracker(bookings);

  return (
    <SupplierLayout>
      <div className="mx-auto max-w-[1600px] space-y-6 [&_h2]:font-sans [&_h3]:font-sans">
        <Hero inHouse={countGuests(groups.inHouse)} arriving={countGuests(groups.arriving)} leaving={countGuests(groups.leaving)} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard index={0} icon={Building2} accent="emerald" label="Total properties" hint="Live in portfolio" value={stats?.totalProperties} trend={`+${stats?.newPropertiesThisMonth ?? 0} this month`} href="/supplier/properties" loading={statsLoading} />
          <StatCard index={1} icon={CalendarClock} accent="blue" label="Upcoming bookings" hint="Next 14 days" value={stats?.upcomingBookings14d} trend={`+${stats?.upcomingDelta ?? 0}%`} href="/supplier/bookings" loading={statsLoading} />
          <StatCard index={2} icon={CalendarCheck} accent="amber" label="Total bookings" hint="Lifetime bookings" value={stats?.totalBookings} trend={`+${stats?.totalBookingsDelta ?? 0}%`} href="/supplier/bookings" loading={statsLoading} />
        </div>

        <PropertyPortfolio />

        <BookingMatrix />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <BookingPerformance />
          <OccupancyCard rate={stats?.occupancyRate} delta={stats?.occupancyDelta} loading={statsLoading} />
          <AverageStayCard nights={stats?.avgStayNights} delta={stats?.avgStayDelta} loading={statsLoading} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <ReservationFeed />
          <PerformanceTrend />
        </div>
      </div>
    </SupplierLayout>
  );
}
