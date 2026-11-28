import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { addDays, differenceInCalendarDays, format, formatDistanceToNowStrict } from 'date-fns';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bath,
  BadgeCheck,
  BedDouble,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Landmark,
  Mail,
  PauseCircle,
  ShieldCheck,
  Star,
  Wallet,
  CalendarX2,
  ChevronDown,
  Download,
  Eye,
  Filter,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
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
  useSupplierReviews,
  useSupplierStats,
  useSupplierTrend,
  type PaymentStatus,
  type PropertyStatus,
  type SupplierBooking,
  type TrackerKey,
  type TrendPeriod,
} from '@/hooks/useSupplier';
import { cn } from '@/lib/utils';

const BRAND = '#0f3d2e';
const card = 'rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04)]';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
});

function greeting(date: Date) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const statusTone = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15 [--dot:theme(colors.emerald.500)]',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/15 [--dot:theme(colors.amber.500)]',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/15 [--dot:theme(colors.blue.500)]',
  red: 'bg-red-50 text-red-700 ring-red-600/15 [--dot:theme(colors.red.500)]',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15 [--dot:theme(colors.violet.500)]',
  zinc: 'bg-zinc-100 text-zinc-600 ring-zinc-500/15 [--dot:theme(colors.zinc.400)]',
};

const paymentTone: Record<PaymentStatus, keyof typeof statusTone> = {
  paid: 'green',
  pending: 'amber',
  partial: 'blue',
  refunded: 'red',
};

const periodLabels: Record<TrendPeriod, string> = { '3m': 'Last 3 months', '6m': 'Last 6 months', '12m': 'Last 12 months' };

function Badge({ tone, children, dot = true, className }: { tone: keyof typeof statusTone; children: React.ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset', statusTone[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-[var(--dot)]" />}
      {children}
    </span>
  );
}

function Delta({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-medium tabular-nums', up ? 'text-emerald-600' : 'text-red-600')}>
      <Icon className="h-3.5 w-3.5" />
      {up ? '+' : ''}
      {value}
      {suffix}
    </span>
  );
}

function LiveDot() {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
      </span>
      Live
    </span>
  );
}

function CardHeader({ title, description, action, badge }: { title: string; description?: string; action?: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
          {badge}
        </div>
        {description && <p className="mt-0.5 text-xs text-zinc-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function PeriodSelect({ value, onChange }: { value: TrendPeriod; onChange: (p: TrendPeriod) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as TrendPeriod)}>
      <SelectTrigger className="h-8 w-[136px] rounded-md border-zinc-200 text-xs shadow-none">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(periodLabels) as TrendPeriod[]).map((p) => (
          <SelectItem key={p} value={p} className="text-xs">
            {periodLabels[p]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Sparkline({ values, color, id, className }: { values: number[]; color: string; id: string; className?: string }) {
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => [(i / Math.max(values.length - 1, 1)) * 100, 30 - (v / max) * 26] as const);
  const line = pts.map(([x, y]) => `${x},${y}`).join(' ');
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={cn('h-8 w-full', className)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.18} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={`0,32 ${line} 100,32`} fill={`url(#${id})`} />
      <polyline points={line} fill="none" stroke={color} strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const tooltipStyle = {
  backgroundColor: 'white',
  border: '1px solid #e4e4e7',
  borderRadius: 8,
  boxShadow: '0 8px 24px -8px rgba(24,24,27,0.18)',
  fontSize: 12,
  padding: '8px 10px',
};

/* ---------------- Hero ---------------- */

function Hero({ inHouse, arriving, leaving, monthPayout }: { inHouse: number; arriving: number; leaving: number; monthPayout?: string }) {
  const { data: profile, isLoading } = useSupplierProfile();
  const { data: properties } = useSupplierProperties();
  const top = properties ? [...properties].sort((a, b) => b.occupancy - a.occupancy)[0] : undefined;
  const now = new Date();
  const metrics = [
    { label: 'Guests in house', value: inHouse, icon: Users },
    { label: 'Arriving today', value: arriving, icon: LogIn },
    { label: 'Leaving today', value: leaving, icon: LogOut },
    { label: 'Payout this month', value: monthPayout ?? '—', icon: ArrowUpRight },
  ];

  return (
    <motion.section {...fadeUp(0)} className="grid overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04)] lg:grid-cols-[1fr_380px]">
      <div className="relative overflow-hidden p-6 text-white lg:p-8" style={{ backgroundColor: BRAND }}>
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '32px 32px' }}
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-100/80">
            <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 font-medium text-emerald-50 ring-1 ring-inset ring-white/15">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" /> Verified supplier partner
            </span>
            <span>{format(now, 'EEEE, d MMMM yyyy')}</span>
          </div>
          {isLoading ? (
            <Skeleton className="mt-4 h-8 w-72 bg-white/15" />
          ) : (
            <h1 className="mt-4 text-2xl font-semibold tracking-tight lg:text-[28px]">
              {greeting(now)}, {profile?.companyName}
            </h1>
          )}
          <p className="mt-1.5 max-w-lg text-sm text-emerald-50/70">
            Your portfolio at a glance — occupancy, guest movement and payouts, synchronised in real time.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="sm" className="h-9 rounded-md bg-white px-3.5 text-[13px] font-medium text-zinc-900 hover:bg-zinc-100">
              <Link to="/supplier/properties">
                <Plus className="mr-1.5 h-4 w-4" /> Add property
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost" className="h-9 rounded-md px-3.5 text-[13px] font-medium text-white ring-1 ring-inset ring-white/25 hover:bg-white/10 hover:text-white">
              <Link to="/supplier/bookings">
                View bookings <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-white/10 ring-1 ring-white/10 md:grid-cols-4">
            {metrics.map((m) => (
              <div key={m.label} className="bg-[#0f3d2e]/90 px-4 py-3 backdrop-blur">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-100/70">
                  <m.icon className="h-3.5 w-3.5" /> {m.label}
                </dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">{m.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="relative hidden min-h-[260px] lg:block">
        <img src={top?.image ?? heroImage} alt={top?.name ?? ''} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-zinc-950/10 to-transparent" />
        {top && (
          <div className="absolute inset-x-4 bottom-4 rounded-lg bg-white/95 p-3 shadow-lg backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">Top performer</p>
              <Badge tone="green">{top.occupancy}% occupied</Badge>
            </div>
            <p className="mt-1 truncate text-sm font-semibold text-zinc-900">{top.name}</p>
            <p className="flex items-center gap-1 text-xs text-zinc-500">
              <MapPin className="h-3 w-3" /> {top.city}, {top.postcode}
            </p>
          </div>
        )}
      </div>
    </motion.section>
  );
}

/* ---------------- KPI cards ---------------- */

function KpiCard({
  label,
  value,
  delta,
  deltaSuffix,
  hint,
  series,
  color,
  href,
  index,
  loading,
}: {
  label: string;
  value?: string | number;
  delta: number;
  deltaSuffix?: string;
  hint: string;
  series: number[];
  color: string;
  href: string;
  index: number;
  loading: boolean;
}) {
  return (
    <motion.div {...fadeUp(0.08 + index * 0.05)}>
      <Link to={href} className={cn(card, 'group block p-4 transition-colors hover:border-zinc-300')}>
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-medium text-zinc-500">{label}</p>
          <ArrowUpRight className="h-4 w-4 text-zinc-300 transition-colors group-hover:text-zinc-500" />
        </div>
        <div className="mt-2 flex items-end justify-between gap-4">
          <div>
            {loading ? <Skeleton className="h-8 w-16" /> : <p className="text-[26px] font-semibold leading-none tracking-tight tabular-nums text-zinc-900">{value}</p>}
            <p className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500">
              <Delta value={delta} suffix={deltaSuffix} /> {hint}
            </p>
          </div>
          <Sparkline values={series} color={color} id={`kpi-${index}`} className="h-10 w-24" />
        </div>
      </Link>
    </motion.div>
  );
}

/* ---------------- Performance trend ---------------- */

function PerformanceTrend() {
  const [period, setPeriod] = useState<TrendPeriod>('6m');
  const { data, isLoading } = useSupplierTrend(period);
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const totals = useMemo(
    () => (data ?? []).reduce((acc, p) => ({ bookings: acc.bookings + p.bookings, payout: acc.payout + p.payout }), { bookings: 0, payout: 0 }),
    [data],
  );

  return (
    <motion.section {...fadeUp(0.25)} className={cn(card, 'flex flex-col lg:col-span-8')}>
      <CardHeader title="Performance trend" description="Booking count and supplier payout by check-in month" action={<PeriodSelect value={period} onChange={setPeriod} />} />
      <div className="flex flex-wrap gap-8 px-5 pt-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="h-2 w-2 rounded-sm bg-emerald-600" /> Bookings
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{isLoading ? '—' : totals.bookings}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="h-2 w-2 rounded-sm bg-blue-500" /> Supplier payout
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{isLoading ? '—' : formatMoney(totals.payout, currency)}</p>
        </div>
      </div>
      <div className="h-[260px] px-2 pb-3 pt-2">
        {isLoading ? (
          <Skeleton className="m-3 h-[230px] rounded-lg" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="trendBookings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="trendPayout" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#f4f4f5" vertical={false} />
              <XAxis dataKey="month" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} dy={6} />
              <YAxis yAxisId="left" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} width={32} />
              <YAxis yAxisId="right" orientation="right" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} width={40} tickFormatter={(v: number) => `£${Math.round(v / 1000)}k`} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: '#d4d4d8', strokeDasharray: '3 3' }} formatter={(value: number, name: string) => (name === 'Supplier payout' ? formatMoney(value, currency) : value)} />
              <Area yAxisId="left" type="monotone" dataKey="bookings" name="Bookings" stroke="#059669" strokeWidth={2} fill="url(#trendBookings)" activeDot={{ r: 4, strokeWidth: 0 }} />
              <Area yAxisId="right" type="monotone" dataKey="payout" name="Supplier payout" stroke="#3b82f6" strokeWidth={2} fill="url(#trendPayout)" activeDot={{ r: 4, strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.section>
  );
}

/* ---------------- Portfolio health ---------------- */

function PortfolioHealth() {
  const { data: stats, isLoading } = useSupplierStats();
  const { data: properties } = useSupplierProperties();
  const rate = stats?.occupancyRate ?? 0;
  const r = 44;
  const circ = 2 * Math.PI * r;
  const active = (properties ?? []).filter((p) => p.status === 'active');
  const ranked = [...active].sort((a, b) => b.occupancy - a.occupancy).slice(0, 4);

  return (
    <motion.section {...fadeUp(0.3)} className={cn(card, 'flex flex-col lg:col-span-4')}>
      <CardHeader title="Portfolio health" description="Current occupancy and average stay across bookings" />
      <div className="flex items-center gap-5 px-5 pt-5">
        <div className="relative h-28 w-28 shrink-0">
          <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
            <circle cx="50" cy="50" r={r} fill="none" stroke="#f4f4f5" strokeWidth="8" />
            <motion.circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="#059669"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circ}
              initial={{ strokeDashoffset: circ }}
              animate={{ strokeDashoffset: circ * (1 - rate / 100) }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold tabular-nums">{isLoading ? '—' : `${rate}%`}</span>
            <span className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">Occupancy</span>
          </div>
        </div>
        <dl className="flex-1 space-y-3">
          <div>
            <dt className="text-xs text-zinc-500">Occupancy rate</dt>
            <dd className="mt-0.5">
              <Delta value={stats?.occupancyDelta ?? 0} /> <span className="text-xs text-zinc-400">vs last month</span>
            </dd>
          </div>
          <div className="border-t border-zinc-100 pt-3">
            <dt className="text-xs text-zinc-500">Average stay</dt>
            <dd className="mt-0.5 flex items-baseline gap-2">
              <span className="text-lg font-semibold tabular-nums">{isLoading ? '—' : stats?.avgStayNights}</span>
              <span className="text-xs text-zinc-500">nights</span>
              <Delta value={stats?.avgStayDelta ?? 0} />
            </dd>
          </div>
        </dl>
      </div>
      <div className="mt-5 flex-1 space-y-3 border-t border-zinc-100 px-5 py-4">
        <p className="text-xs font-medium text-zinc-500">Occupancy by property</p>
        {ranked.length === 0
          ? [...Array(4)].map((_, i) => <Skeleton key={i} className="h-5 w-full" />)
          : ranked.map((p) => (
              <div key={p.id}>
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-zinc-700">{p.name}</span>
                  <span className="tabular-nums text-zinc-500">{p.occupancy}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                  <motion.div className="h-full rounded-full bg-emerald-600" initial={{ width: 0 }} animate={{ width: `${p.occupancy}%` }} transition={{ duration: 0.8, delay: 0.4 }} />
                </div>
              </div>
            ))}
      </div>
    </motion.section>
  );
}

/* ---------------- Booking dispatch matrix ---------------- */

const matrixTiles: { key: TrackerKey; label: string; color: string }[] = [
  { key: 'all', label: 'All bookings', color: '#18181b' },
  { key: 'inHouse', label: 'In house now', color: '#059669' },
  { key: 'arriving', label: 'Arriving today', color: '#ea580c' },
  { key: 'leaving', label: 'Leaving today', color: '#7c3aed' },
  { key: 'ending7', label: 'Ending ≤ 7 days', color: '#0d9488' },
  { key: 'upcoming', label: 'Upcoming', color: '#2563eb' },
  { key: 'extended', label: 'Extensions', color: '#16a34a' },
];

function matchesQuery(b: SupplierBooking, query: string) {
  const q = query.trim().toLowerCase();
  return !q || [b.reference, b.guestName, b.propertyName, b.propertyCity, b.propertyPostcode].some((v) => v.toLowerCase().includes(q));
}

function stayStatus(b: SupplierBooking, today: Date) {
  const nights = nightsBetween(b.checkIn, b.checkOut);
  const elapsed = Math.min(Math.max(differenceInCalendarDays(today, new Date(b.checkIn)), 0), nights);
  const startsIn = differenceInCalendarDays(new Date(b.checkIn), today);
  if (startsIn > 0) return { label: `Starts in ${startsIn}d`, tone: 'blue' as const, nights, elapsed, bar: 'bg-blue-500' };
  if (elapsed >= nights) return { label: 'Checked out', tone: 'zinc' as const, nights, elapsed, bar: 'bg-zinc-400' };
  if (startsIn === 0) return { label: 'Arriving today', tone: 'amber' as const, nights, elapsed, bar: 'bg-amber-500' };
  return { label: 'In house', tone: 'green' as const, nights, elapsed, bar: 'bg-emerald-600' };
}

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const matrixColumns = ['Booking', 'Guest', 'Property', 'Check-in', 'Check-out', 'Stay progress', 'Extension', 'Your payout', 'Settlement', ''];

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

  // Per-bucket counts for each of the last 7 days, for the strip sparklines.
  const sparks = useMemo(() => {
    const list = (bookings ?? []).filter((b) => b.status !== 'cancelled');
    return Object.fromEntries(
      matrixTiles.map((t) => [t.key, Array.from({ length: 7 }, (_, i) => list.filter((b) => TRACKER_FILTERS[t.key](b, addDays(today, i - 6))).length)]),
    ) as Record<TrackerKey, number[]>;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings]);

  // Top-bar search lands here via ?q=: jump to the first bucket that has a match.
  useEffect(() => {
    setQuery(urlQuery);
    if (!urlQuery || !bookings) return;
    setPayment('all');
    const tab = matrixTiles.find((t) => groups[t.key].some((b) => matchesQuery(b, urlQuery)));
    if (tab) setActive(tab.key);
    document.getElementById('booking-tracker')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery, bookings]);

  const exportCsv = () => {
    const header = ['Reference', 'Guest', 'Email', 'Property', 'City', 'Postcode', 'Check-in', 'Check-out', 'Guests', 'Extension nights', 'Payout', 'Settlement', 'Status'];
    const lines = rows.map((b) => [
      b.reference, b.guestName, b.guestEmail, b.propertyName, b.propertyCity, b.propertyPostcode,
      format(new Date(b.checkIn), 'yyyy-MM-dd'), format(new Date(b.checkOut), 'yyyy-MM-dd'), b.guests, b.extensionNights,
      (b.payout + b.extensionPayout).toFixed(2), b.paymentStatus, b.status,
    ]);
    const csv = [header, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-${active}-${format(today, 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const total = groups.all.length || 1;

  return (
    <motion.section id="booking-tracker" {...fadeUp(0.35)} className={cn(card, 'scroll-mt-20 overflow-hidden')}>
      <CardHeader
        title="Booking dispatch matrix"
        description="Every stay, movement and payout across your portfolio"
        badge={<LiveDot />}
        action={
          <Button asChild variant="outline" size="sm" className="h-8 rounded-md border-zinc-200 text-xs font-medium shadow-none">
            <Link to="/supplier/bookings">
              View all <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 border-b border-zinc-100 sm:grid-cols-4 xl:grid-cols-7">
        {matrixTiles.map((tile) => {
          const isActive = active === tile.key;
          const count = groups[tile.key].length;
          return (
            <button
              key={tile.key}
              type="button"
              onClick={() => setActive(tile.key)}
              className={cn(
                'group relative border-b border-r border-zinc-100 px-4 pb-3 pt-4 text-left transition-colors last:border-r-0 xl:border-b-0',
                isActive ? 'bg-zinc-50' : 'hover:bg-zinc-50/60',
              )}
            >
              {isActive && <motion.span layoutId="matrix-active" className="absolute inset-x-0 top-0 h-0.5" style={{ backgroundColor: tile.color }} />}
              <p className={cn('flex items-center gap-1.5 text-xs font-medium', isActive ? 'text-zinc-900' : 'text-zinc-500')}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tile.color }} />
                {tile.label}
              </p>
              <div className="mt-2 flex items-end justify-between gap-2">
                <div>
                  {isLoading ? <Skeleton className="h-7 w-8" /> : <p className="text-2xl font-semibold leading-none tabular-nums text-zinc-900">{count}</p>}
                  <p className="mt-1.5 text-[11px] tabular-nums text-zinc-400">{tile.key === 'all' ? 'active stays' : `${Math.round((count / total) * 100)}% of stays`}</p>
                </div>
                {sparks[tile.key] && <Sparkline values={sparks[tile.key]} color={tile.color} id={`spark-${tile.key}`} className="h-7 w-14 opacity-80" />}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by reference, guest, property…"
            className="h-8 rounded-md border-zinc-200 pl-8 text-xs shadow-none placeholder:text-zinc-400 focus-visible:ring-1 focus-visible:ring-emerald-600/40 focus-visible:ring-offset-0"
          />
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className={cn('h-8 rounded-md border-zinc-200 text-xs font-medium shadow-none', payment !== 'all' && 'border-emerald-300 bg-emerald-50 text-emerald-800')}>
                <Filter className="mr-1.5 h-3.5 w-3.5" />
                <span className="capitalize">{payment === 'all' ? 'Settlement' : payment}</span>
                <ChevronDown className="ml-1 h-3.5 w-3.5 text-zinc-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuLabel className="text-xs">Settlement status</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={payment} onValueChange={(v) => setPayment(v as 'all' | PaymentStatus)}>
                {(['all', 'paid', 'pending', 'partial', 'refunded'] as const).map((p) => (
                  <DropdownMenuRadioItem key={p} value={p} className="text-xs capitalize">
                    {p === 'all' ? 'All statuses' : p}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length} className="h-8 rounded-md border-zinc-200 text-xs font-medium shadow-none">
            <Download className="mr-1.5 h-3.5 w-3.5" /> Export
          </Button>
        </div>
      </div>

      <div className="border-t border-zinc-100">
        <Table>
          <TableHeader>
            <TableRow className="border-zinc-100 bg-zinc-50/80 hover:bg-zinc-50/80">
              {matrixColumns.map((h, i) => (
                <TableHead key={i} className={cn('h-9 whitespace-nowrap text-[11px] font-medium text-zinc-500 first:pl-5 last:pr-5', (h === 'Your payout' || h === '') && 'text-right')}>
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i} className="border-zinc-100 hover:bg-transparent">
                  {matrixColumns.map((_, j) => (
                    <TableCell key={j} className="first:pl-5 last:pr-5">
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={matrixColumns.length}>
                  <div className="flex flex-col items-center justify-center py-14 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50">
                      <CalendarX2 className="h-4 w-4 text-zinc-400" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-zinc-900">No bookings found</p>
                    <p className="mt-0.5 text-xs text-zinc-500">Try another segment, clear the search or reset the settlement filter.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((b, i) => {
                const s = stayStatus(b, today);
                return (
                  <motion.tr
                    key={b.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.025 }}
                    onClick={() => setSelected(b)}
                    className="cursor-pointer border-b border-zinc-100 text-[13px] text-zinc-700 transition-colors last:border-0 hover:bg-zinc-50"
                  >
                    <TableCell className="pl-5 font-mono text-xs font-medium text-zinc-900">{b.reference}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-semibold text-zinc-600">{initialsOf(b.guestName)}</span>
                        <div className="leading-tight">
                          <p className="whitespace-nowrap font-medium text-zinc-900">{b.guestName}</p>
                          <p className="text-[11px] text-zinc-500">
                            {b.guests} guest{b.guests > 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="leading-tight">
                      <p className="whitespace-nowrap text-zinc-900">{b.propertyName}</p>
                      <p className="whitespace-nowrap text-[11px] text-zinc-500">
                        {b.propertyCity} · {b.propertyPostcode}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">{format(new Date(b.checkIn), 'd MMM yyyy')}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">{format(new Date(b.checkOut), 'd MMM yyyy')}</TableCell>
                    <TableCell className="min-w-[170px]">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={s.tone}>{s.label}</Badge>
                        <span className="text-[11px] tabular-nums text-zinc-500">
                          {s.elapsed}/{s.nights}n
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-zinc-100">
                        <div className={cn('h-full rounded-full', s.bar)} style={{ width: `${(s.elapsed / s.nights) * 100}%` }} />
                      </div>
                    </TableCell>
                    <TableCell>{b.extensionNights > 0 ? <Badge tone="violet" dot={false}>+{b.extensionNights} nights</Badge> : <span className="text-zinc-300">—</span>}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-medium tabular-nums text-zinc-900">{formatMoney(b.payout + b.extensionPayout, currency)}</TableCell>
                    <TableCell>
                      <Badge tone={paymentTone[b.paymentStatus]} className="capitalize">{b.paymentStatus}</Badge>
                    </TableCell>
                    <TableCell className="pr-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-zinc-400 hover:text-zinc-900" aria-label={`Actions for ${b.reference}`}>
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
      {!isLoading && (
        <div className="flex items-center justify-between border-t border-zinc-100 px-5 py-2.5 text-xs text-zinc-500">
          <span>
            Showing <b className="font-medium text-zinc-900">{rows.length}</b> of {groups[active].length} in {matrixTiles.find((t) => t.key === active)?.label.toLowerCase()}
          </span>
          <span className="tabular-nums">
            Payout {formatMoney(rows.reduce((sum, b) => sum + b.payout + b.extensionPayout, 0), currency)}
          </span>
        </div>
      )}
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
        ['Settlement', <Badge key="p" tone={paymentTone[booking.paymentStatus]} className="capitalize">{booking.paymentStatus}</Badge>],
      ]
    : [];
  return (
    <Sheet open={!!booking} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto font-sans sm:max-w-md">
        {booking && s && (
          <>
            <SheetHeader>
              <SheetTitle className="font-sans">Booking {booking.reference}</SheetTitle>
              <SheetDescription asChild>
                <div>
                  <Badge tone={s.tone}>{s.label}</Badge>
                </div>
              </SheetDescription>
            </SheetHeader>
            <dl className="mt-6 divide-y divide-zinc-100 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="text-right font-medium text-zinc-900">{v}</dd>
                </div>
              ))}
            </dl>
            <Button asChild className="mt-6 w-full" style={{ backgroundColor: BRAND }}>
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

/* ---------------- Property portfolio ---------------- */

function PropertyPortfolio() {
  const { data: properties, isLoading } = useSupplierProperties();
  const [status, setStatus] = useState<'all' | PropertyStatus>('all');
  const list = (properties ?? []).filter((p) => status === 'all' || p.status === status).slice(0, 6);

  return (
    <motion.section id="portfolio" {...fadeUp(0.4)} className={cn(card, 'scroll-mt-20 lg:col-span-8')}>
      <CardHeader
        title="Property portfolio"
        description={properties ? `${properties.filter((p) => p.status === 'active').length} of ${properties.length} listings live` : 'Loading listings…'}
        action={
          <div className="flex rounded-md border border-zinc-200 p-0.5">
            {(['all', 'active', 'inactive'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={cn('rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors', status === s ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:text-zinc-900')}
              >
                {s}
              </button>
            ))}
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading
          ? [...Array(6)].map((_, i) => <Skeleton key={i} className="h-64 rounded-lg" />)
          : list.map((p, i) => (
              <motion.article
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                className="group overflow-hidden rounded-lg border border-zinc-200 bg-white transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100">
                  <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <div className="absolute left-2.5 top-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-white/95 px-1.5 py-0.5 text-[11px] font-medium text-zinc-700 shadow-sm">
                      <span className={cn('h-1.5 w-1.5 rounded-full', p.status === 'active' ? 'bg-emerald-500' : 'bg-zinc-400')} />
                      {p.status === 'active' ? 'Live' : 'Paused'}
                    </span>
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-zinc-900">{p.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
                        <MapPin className="h-3 w-3" /> {p.city} · {p.postcode}
                      </p>
                    </div>
                    {p.status === 'active' && (
                      <div className="text-right">
                        <p className="text-sm font-semibold tabular-nums text-zinc-900">{p.occupancy}%</p>
                        <p className="text-[10px] text-zinc-400">occupied</p>
                      </div>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 font-medium text-zinc-900">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {p.rating.toFixed(1)}
                      <span className="font-normal text-zinc-400">({p.reviewCount})</span>
                    </span>
                    <span className="tabular-nums text-zinc-500">
                      <span className="font-semibold text-zinc-900">{formatMoney(p.nightlyRate, 'GBP').replace('.00', '')}</span> / night
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3 border-t border-zinc-100 pt-2.5 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {p.maxGuests}
                    </span>
                    <span className="flex items-center gap-1">
                      <BedDouble className="h-3.5 w-3.5" /> {p.beds}
                    </span>
                    <span className="flex items-center gap-1">
                      <Bath className="h-3.5 w-3.5" /> {p.baths}
                    </span>
                    <Link to="/supplier/properties" className="ml-auto inline-flex items-center gap-0.5 font-medium text-zinc-900 hover:text-emerald-700">
                      Manage <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
      </div>
    </motion.section>
  );
}

/* ---------------- Reservation feed ---------------- */

function ReservationFeed() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const recent = [...(bookings ?? [])].sort((a, b) => b.bookedAt.localeCompare(a.bookedAt)).slice(0, 7);

  return (
    <motion.section {...fadeUp(0.45)} className={cn(card, 'flex flex-col lg:col-span-4')}>
      <CardHeader
        title="Recent reservations"
        badge={<LiveDot />}
        action={
          <Link to="/supplier/bookings" className="text-xs font-medium text-zinc-500 hover:text-zinc-900">
            View all
          </Link>
        }
      />
      <ol className="flex-1 divide-y divide-zinc-100">
        {isLoading
          ? [...Array(6)].map((_, i) => (
              <li key={i} className="px-5 py-3">
                <Skeleton className="h-9 w-full" />
              </li>
            ))
          : recent.map((b) => (
              <li key={b.id} className="flex items-start gap-3 px-5 py-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/10">
                  {initialsOf(b.guestName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-zinc-600">
                    <span className="font-medium text-zinc-900">{b.guestName}</span> booked {b.propertyName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500">
                    <CalendarClock className="h-3 w-3" />
                    {format(new Date(b.checkIn), 'd MMM')} – {format(new Date(b.checkOut), 'd MMM')}
                    <span className="text-zinc-300">·</span>
                    {formatDistanceToNowStrict(new Date(b.bookedAt), { addSuffix: true })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[13px] font-medium tabular-nums text-zinc-900">{formatMoney(b.payout + b.extensionPayout, currency)}</p>
                  <p className={cn('text-[11px] font-medium capitalize', b.status === 'confirmed' ? 'text-emerald-600' : 'text-amber-600')}>{b.status}</p>
                </div>
              </li>
            ))}
      </ol>
    </motion.section>
  );
}

/* ---------------- Today's schedule ---------------- */

const countGuests = (list: SupplierBooking[]) => list.reduce((sum, b) => sum + b.guests, 0);

function ScheduleList({ title, icon: Icon, time, list, tone, currency }: { title: string; icon: typeof LogIn; time: string; list: SupplierBooking[]; tone: 'amber' | 'violet'; currency: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          <span className={cn('flex h-6 w-6 items-center justify-center rounded-md', tone === 'amber' ? 'bg-orange-50 text-orange-600' : 'bg-violet-50 text-violet-600')}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          {title}
        </p>
        <span className="text-xs tabular-nums text-zinc-400">{list.length} stays · {list.reduce((n, b) => n + b.guests, 0)} guests</span>
      </div>
      {list.length === 0 ? (
        <p className="px-5 pb-5 pt-2 text-xs text-zinc-400">Nothing scheduled today.</p>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {list.map((b) => (
            <li key={b.id} className="flex items-center gap-3 px-5 py-3">
              <div className="w-12 shrink-0 text-center">
                <p className="text-sm font-semibold tabular-nums text-zinc-900">{time}</p>
                <p className="text-[10px] uppercase text-zinc-400">{tone === 'amber' ? 'from' : 'by'}</p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-semibold text-zinc-600">{initialsOf(b.guestName)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-zinc-900">{b.guestName}</p>
                <p className="truncate text-xs text-zinc-500">
                  {b.propertyName} · {b.guests} {b.guests === 1 ? 'guest' : 'guests'} · {b.reference}
                </p>
              </div>
              <div className="hidden text-right sm:block">
                <p className="text-[13px] font-medium tabular-nums text-zinc-900">{formatMoney(b.payout + b.extensionPayout, currency)}</p>
                <Badge tone={paymentTone[b.paymentStatus]} className="mt-0.5 capitalize">{b.paymentStatus}</Badge>
              </div>
              <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-zinc-400 hover:text-zinc-900">
                <a href={`mailto:${b.guestEmail}?subject=${encodeURIComponent(`Your stay ${b.reference}`)}`} aria-label={`Email ${b.guestName}`}>
                  <Mail className="h-4 w-4" />
                </a>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TodaySchedule() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const { data: profile } = useSupplierProfile();
  const { today, groups } = useBookingTracker(bookings);
  const currency = profile?.currency ?? 'GBP';
  return (
    <motion.section {...fadeUp(0.2)} className={cn(card, 'flex flex-col lg:col-span-8')}>
      <CardHeader
        title="Today's schedule"
        description={`Arrivals and departures for ${format(today, 'EEEE d MMMM')}`}
        badge={<LiveDot />}
        action={
          <Button asChild variant="outline" size="sm" className="h-8 rounded-md border-zinc-200 text-xs font-medium shadow-none">
            <a href="#booking-tracker">
              Open dispatch <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </a>
          </Button>
        }
      />
      {isLoading ? (
        <div className="space-y-3 p-5">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      ) : (
        <div className="grid divide-y divide-zinc-100 md:grid-cols-2 md:divide-x md:divide-y-0">
          <ScheduleList title="Arrivals" icon={LogIn} time="15:00" list={groups.arriving} tone="amber" currency={currency} />
          <ScheduleList title="Departures" icon={LogOut} time="11:00" list={groups.leaving} tone="violet" currency={currency} />
        </div>
      )}
      <dl className="mt-auto grid grid-cols-3 divide-x divide-zinc-100 border-t border-zinc-100 bg-zinc-50/60">
        {[
          { label: 'Guests in house', value: countGuests(groups.inHouse) },
          { label: 'Checking out ≤ 7 days', value: groups.ending7.length },
          { label: 'Arriving next 14 days', value: groups.upcoming.filter((b) => differenceInCalendarDays(new Date(b.checkIn), today) <= 14).length },
        ].map((m) => (
          <div key={m.label} className="px-5 py-3">
            <dt className="text-[11px] text-zinc-500">{m.label}</dt>
            <dd className="mt-0.5 text-base font-semibold tabular-nums text-zinc-900">{isLoading ? '—' : m.value}</dd>
          </div>
        ))}
      </dl>
    </motion.section>
  );
}

/* ---------------- Action centre ---------------- */

function ActionCentre() {
  const { data: bookings } = useSupplierBookings();
  const { data: properties } = useSupplierProperties();
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const list = bookings ?? [];
  const pendingConfirm = list.filter((b) => b.status === 'pending');
  const unsettled = list.filter((b) => b.paymentStatus === 'pending' || b.paymentStatus === 'partial');
  const paused = (properties ?? []).filter((p) => p.status === 'inactive');
  const extended = list.filter((b) => b.extensionNights > 0);
  const items = [
    { icon: Clock, tone: 'bg-amber-50 text-amber-600', title: 'Bookings awaiting confirmation', detail: pendingConfirm.map((b) => b.reference).join(', ') || 'All confirmed', count: pendingConfirm.length, href: '#booking-tracker' },
    { icon: Wallet, tone: 'bg-blue-50 text-blue-600', title: 'Settlements outstanding', detail: formatMoney(unsettled.reduce((n, b) => n + b.payout + b.extensionPayout - b.paidAmount, 0), currency) + ' to be paid out', count: unsettled.length, href: '#payouts' },
    { icon: PauseCircle, tone: 'bg-zinc-100 text-zinc-600', title: 'Paused listings', detail: paused.map((p) => p.name).join(', ') || 'All listings live', count: paused.length, href: '#portfolio' },
    { icon: CalendarDays, tone: 'bg-emerald-50 text-emerald-600', title: 'Stay extensions this period', detail: `${extended.reduce((n, b) => n + b.extensionNights, 0)} extra nights booked`, count: extended.length, href: '#booking-tracker' },
  ];
  const open = items.filter((i) => i.count > 0 && i.icon !== CalendarDays).length;
  return (
    <motion.section {...fadeUp(0.25)} className={cn(card, 'flex flex-col lg:col-span-4')}>
      <CardHeader title="Action centre" description={open ? `${open} areas need your attention` : 'You are all caught up'} badge={open ? <Badge tone="amber">{open} open</Badge> : <Badge tone="green">Clear</Badge>} />
      <ul className="flex-1 divide-y divide-zinc-100">
        {items.map((i) => (
          <li key={i.title}>
            <a href={i.href} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-zinc-50">
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', i.tone)}>
                <i.icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-zinc-900">{i.title}</p>
                <p className="truncate text-xs text-zinc-500">{i.detail}</p>
              </div>
              <span className="min-w-[24px] rounded-md bg-zinc-100 px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums text-zinc-700">{i.count}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        Compliance documents verified · {profile?.responseRate ?? '—'}% response rate
      </div>
    </motion.section>
  );
}

/* ---------------- Availability calendar ---------------- */

const CALENDAR_DAYS = 14;

function AvailabilityCalendar() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const { data: properties } = useSupplierProperties();
  const { today } = useBookingTracker(bookings);
  const days = Array.from({ length: CALENDAR_DAYS }, (_, i) => addDays(today, i));
  const live = (bookings ?? []).filter((b) => b.status !== 'cancelled');
  // When stays overlap, show the most recent check-in so new arrivals stay visible.
  const cellFor = (property: string, day: Date) =>
    live
      .filter((b) => b.propertyName === property && new Date(b.checkIn) <= day && new Date(b.checkOut) > day)
      .sort((a, b) => b.checkIn.localeCompare(a.checkIn))[0];
  const booked = (properties ?? []).filter((p) => p.status === 'active').reduce((n, p) => n + days.filter((d) => cellFor(p.name, d)).length, 0);
  const capacity = (properties ?? []).filter((p) => p.status === 'active').length * CALENDAR_DAYS || 1;

  return (
    <motion.section {...fadeUp(0.4)} className={cn(card, 'overflow-hidden')}>
      <CardHeader
        title="Availability calendar"
        description={`Next ${CALENDAR_DAYS} nights across your portfolio · ${Math.round((booked / capacity) * 100)}% booked`}
        action={
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Booked</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-200" /> Pending</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-zinc-200 bg-white" /> Available</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-zinc-200" /> Paused</span>
          </div>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-separate border-spacing-0 text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-52 border-b border-zinc-100 bg-white px-5 py-2.5 text-left font-medium text-zinc-500">Property</th>
              {days.map((d, i) => (
                <th key={i} className={cn('border-b border-zinc-100 px-0.5 py-2 text-center font-medium', i === 0 ? 'text-emerald-700' : 'text-zinc-500')}>
                  <span className="block text-[10px] uppercase">{format(d, 'EEE')}</span>
                  <span className={cn('mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full tabular-nums', i === 0 && 'bg-emerald-600 text-white')}>{format(d, 'd')}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading || !properties
              ? [...Array(5)].map((_, r) => (
                  <tr key={r}>
                    <td colSpan={CALENDAR_DAYS + 1} className="px-5 py-2">
                      <Skeleton className="h-6 w-full" />
                    </td>
                  </tr>
                ))
              : properties.map((p) => (
                  <tr key={p.id}>
                    <td className="sticky left-0 z-10 border-b border-zinc-100 bg-white px-5 py-2">
                      <div className="flex items-center gap-2.5">
                        <img src={p.image} alt="" className="h-7 w-9 rounded object-cover" />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-zinc-900">{p.name}</p>
                          <p className="text-[11px] text-zinc-400">{formatMoney(p.nightlyRate, 'GBP').replace('.00', '')}/night</p>
                        </div>
                      </div>
                    </td>
                    {days.map((d, i) => {
                      const b = p.status === 'active' ? cellFor(p.name, d) : undefined;
                      const starts = b && differenceInCalendarDays(new Date(b.checkIn), d) === 0;
                      return (
                        <td key={i} className="border-b border-zinc-100 px-0.5 py-2">
                          <div
                            title={b ? `${b.guestName} · ${b.reference}` : p.status === 'active' ? 'Available' : 'Listing paused'}
                            className={cn(
                              'h-7 rounded',
                              p.status !== 'active'
                                ? 'bg-zinc-100 bg-[repeating-linear-gradient(135deg,transparent,transparent_4px,rgba(161,161,170,0.25)_4px,rgba(161,161,170,0.25)_6px)]'
                                : b
                                  ? b.status === 'pending' ? 'bg-emerald-200' : 'bg-emerald-600'
                                  : 'border border-dashed border-zinc-200 bg-white',
                              starts && 'ring-2 ring-inset ring-emerald-900/30',
                            )}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </motion.section>
  );
}

/* ---------------- Payouts ---------------- */

function Payouts() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const list = (bookings ?? []).filter((b) => b.status !== 'cancelled');
  const gross = (b: SupplierBooking) => b.payout + b.extensionPayout;
  const sum = (f: (b: SupplierBooking) => number) => list.reduce((n, b) => n + f(b), 0);
  const settled = sum((b) => (b.paymentStatus === 'refunded' ? 0 : b.paidAmount));
  const awaiting = sum((b) => (b.paymentStatus === 'pending' || b.paymentStatus === 'partial' ? gross(b) - b.paidAmount : 0));
  const refunded = sum((b) => (b.paymentStatus === 'refunded' ? gross(b) : 0));
  const total = settled + awaiting + refunded || 1;
  const now = new Date();
  const nextPayout = addDays(now, ((5 - now.getDay() + 7) % 7) || 7);
  const recent = list
    .filter((b) => b.paymentStatus === 'paid')
    .sort((a, b) => b.checkIn.localeCompare(a.checkIn))
    .slice(0, 4);
  const segments = [
    { label: 'Settled', value: settled, color: 'bg-emerald-600' },
    { label: 'Awaiting', value: awaiting, color: 'bg-amber-400' },
    { label: 'Refunded', value: refunded, color: 'bg-red-400' },
  ];

  return (
    <motion.section id="payouts" {...fadeUp(0.45)} className={cn(card, 'scroll-mt-20 flex flex-col lg:col-span-5')}>
      <CardHeader title="Payouts & settlements" description="Settlement status across active bookings" />
      <div className="p-5">
        <div className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-4">
          <p className="text-xs font-medium text-zinc-500">Next payout · {format(nextPayout, 'EEE d MMM')}</p>
          {isLoading ? <Skeleton className="mt-2 h-8 w-32" /> : <p className="mt-1 text-[26px] font-semibold tracking-tight tabular-nums text-zinc-900">{formatMoney(awaiting, currency)}</p>}
          <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
            <Landmark className="h-3.5 w-3.5" /> {profile?.payoutAccount ?? '—'}
          </p>
        </div>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-zinc-100">
          {segments.map((s) => (
            <motion.div key={s.label} className={s.color} initial={{ width: 0 }} animate={{ width: `${(s.value / total) * 100}%` }} transition={{ duration: 0.8 }} />
          ))}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {segments.map((s) => (
            <div key={s.label}>
              <dt className="flex items-center gap-1.5 text-[11px] text-zinc-500"><span className={cn('h-2 w-2 rounded-full', s.color)} /> {s.label}</dt>
              <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-zinc-900">{formatMoney(s.value, currency)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="border-t border-zinc-100">
        <p className="px-5 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Recently settled</p>
        <ul className="divide-y divide-zinc-100">
          {recent.map((b) => (
            <li key={b.id} className="flex items-center gap-3 px-5 py-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-zinc-900">{b.reference} · {b.guestName}</p>
                <p className="truncate text-[11px] text-zinc-500">{b.propertyName}</p>
              </div>
              <p className="text-[13px] font-medium tabular-nums text-zinc-900">{formatMoney(b.payout + b.extensionPayout, currency)}</p>
            </li>
          ))}
        </ul>
      </div>
    </motion.section>
  );
}

/* ---------------- Guest reviews ---------------- */

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn('h-3.5 w-3.5', i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-zinc-200 text-zinc-200')} />
      ))}
    </span>
  );
}

function GuestReviews() {
  const { data: reviews, isLoading } = useSupplierReviews();
  const { data: properties } = useSupplierProperties();
  const { data: stats } = useSupplierStats();
  const count = (properties ?? []).reduce((n, p) => n + p.reviewCount, 0);
  const avg = count ? (properties ?? []).reduce((n, p) => n + p.rating * p.reviewCount, 0) / count : 0;

  return (
    <motion.section {...fadeUp(0.5)} className={cn(card, 'flex flex-col lg:col-span-7')}>
      <CardHeader title="Guest reviews" description="What guests are saying about your stays" />
      <div className="grid flex-1 gap-0 md:grid-cols-[220px_1fr]">
        <div className="border-b border-zinc-100 p-5 md:border-b-0 md:border-r">
          <p className="text-4xl font-semibold tracking-tight tabular-nums text-zinc-900">{avg ? avg.toFixed(2) : '—'}</p>
          <Stars value={avg} className="mt-2" />
          <p className="mt-1 text-xs text-zinc-500">{count} verified reviews</p>
          <div className="mt-4 space-y-1.5">
            {(stats?.ratingBreakdown ?? [0, 0, 0, 0, 0]).map((pct, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px] text-zinc-500">
                <span className="w-3 tabular-nums">{5 - i}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                  <motion.div className="h-full rounded-full bg-amber-400" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: i * 0.05 }} />
                </div>
                <span className="w-8 text-right tabular-nums">{pct}%</span>
              </div>
            ))}
          </div>
        </div>
        <ul className="divide-y divide-zinc-100">
          {isLoading
            ? [...Array(3)].map((_, i) => (
                <li key={i} className="p-5">
                  <Skeleton className="h-12 w-full" />
                </li>
              ))
            : (reviews ?? []).slice(0, 4).map((r) => (
                <li key={r.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-semibold text-zinc-600">{initialsOf(r.guestName)}</span>
                      <p className="truncate text-[13px] font-medium text-zinc-900">
                        {r.guestName} <span className="font-normal text-zinc-400">· {r.propertyName}</span>
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-zinc-400">{formatDistanceToNowStrict(new Date(r.createdAt), { addSuffix: true })}</span>
                  </div>
                  <Stars value={r.rating} className="mt-1.5" />
                  <p className="mt-1 text-[13px] leading-relaxed text-zinc-600">“{r.comment}”</p>
                </li>
              ))}
        </ul>
      </div>
    </motion.section>
  );
}

/* ---------------- Footer ---------------- */

function DashboardFooter() {
  return (
    <footer className="flex flex-col gap-3 border-t border-zinc-200 pt-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
      <p>© {new Date().getFullYear()} Grhum Limited · Supplier Partner Portal</p>
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> All systems operational</span>
        <a href="mailto:partners@grhum.com" className="hover:text-zinc-900">Partner support</a>
        <a href="#" className="hover:text-zinc-900">Terms</a>
        <a href="#" className="hover:text-zinc-900">Privacy</a>
      </div>
    </footer>
  );
}

/* ---------------- Page ---------------- */

export default function SupplierDashboard() {
  const { data: stats, isLoading: statsLoading } = useSupplierStats();
  const { data: profile } = useSupplierProfile();
  const { data: bookings } = useSupplierBookings();
  const { data: trend } = useSupplierTrend('12m');
  const { today, groups } = useBookingTracker(bookings);
  const currency = profile?.currency ?? 'GBP';
  const series = (key: 'bookings' | 'payout' | 'occupancy') => (trend ?? []).slice(-8).map((p) => p[key]);
  const thisMonth = trend?.[trend.length - 1];
  // Cumulative arrivals over the next 14 days, ending at the KPI value.
  const upcomingByDay = Array.from({ length: 14 }, (_, i) =>
    (bookings ?? []).filter((b) => {
      const d = differenceInCalendarDays(new Date(b.checkIn), today);
      return b.status !== 'cancelled' && d > 0 && d <= i + 1;
    }).length,
  );

  return (
    <SupplierLayout title="Dashboard">
      <div className="mx-auto max-w-[1480px] space-y-6">
        <Hero
          inHouse={countGuests(groups.inHouse)}
          arriving={countGuests(groups.arriving)}
          leaving={countGuests(groups.leaving)}
          monthPayout={thisMonth ? formatMoney(thisMonth.payout, currency) : undefined}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard index={0} label="Total properties" value={stats?.totalProperties} delta={stats?.newPropertiesThisMonth ?? 0} deltaSuffix="" hint="new this month" series={[4, 4, 5, 5, 5, 6, 6, stats?.totalProperties ?? 7]} color="#18181b" href="/supplier/properties" loading={statsLoading} />
          <KpiCard index={1} label="Upcoming · next 14 days" value={stats?.upcomingBookings14d} delta={stats?.upcomingDelta ?? 0} hint="vs prior period" series={upcomingByDay} color="#2563eb" href="/supplier/bookings" loading={statsLoading} />
          <KpiCard index={2} label="Total bookings" value={stats?.totalBookings} delta={stats?.totalBookingsDelta ?? 0} hint="vs last month" series={series('bookings')} color="#059669" href="/supplier/bookings" loading={statsLoading} />
          <KpiCard index={3} label="Occupancy rate" value={stats ? `${stats.occupancyRate}%` : undefined} delta={stats?.occupancyDelta ?? 0} hint="vs last month" series={series('occupancy')} color="#d97706" href="/supplier/properties" loading={statsLoading} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <TodaySchedule />
          <ActionCentre />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <PerformanceTrend />
          <PortfolioHealth />
        </div>

        <BookingMatrix />

        <AvailabilityCalendar />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Payouts />
          <GuestReviews />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <PropertyPortfolio />
          <ReservationFeed />
        </div>

        <DashboardFooter />
      </div>
    </SupplierLayout>
  );
}
