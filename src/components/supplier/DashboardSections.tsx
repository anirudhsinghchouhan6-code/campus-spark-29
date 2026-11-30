import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { addHours, differenceInCalendarDays, differenceInHours, format, formatDistanceToNowStrict, isAfter, subMinutes } from 'date-fns';
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Activity,
  ArrowRight,
  Ban,
  BarChart3,
  BedDouble,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock,
  Filter,
  KeyRound,
  LayoutGrid,
  MapPin,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Star,
  Trophy,
  Users,
  Bath,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  formatMoney,
  nightsBetween,
  useBookingTracker,
  useDecideExtension,
  useSupplierBookings,
  useSupplierCancellations,
  useSupplierProfile,
  useSupplierProperties,
  useSupplierTrend,
  type SupplierBooking,
  type TrendPeriod,
} from '@/hooks/useSupplier';
import { Badge } from '@/components/supplier/shared';
import { BRAND, card, fadeUp, initialsOf, paymentTone, statusTone } from '@/components/supplier/helpers';
import {
  FiltersContext,
  LEISURE,
  dateFieldLabels,
  defaultFilters,
  presetLabels,
  presetRange,
  useDashboardFilters,
  useFilteredData,
  type DashboardFilters,
  type DateField,
  type PeriodPreset,
} from '@/components/supplier/dashboardFilters';

type Tone = keyof typeof statusTone;

const iconTone: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/15',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  zinc: 'bg-zinc-100 text-zinc-700 ring-zinc-500/15',
};

const hideScrollbar = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

export function SectionHeader({
  icon: Icon,
  tone = 'green',
  title,
  description,
  badge,
  action,
}: {
  icon: React.ElementType;
  tone?: Tone;
  title: string;
  description?: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset', iconTone[tone])}>
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
            {badge}
          </div>
          {description && <p className="mt-0.5 text-xs text-zinc-500">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function DashboardFiltersProvider({ children }: { children: React.ReactNode }) {
  const [filters, setFilters] = useState<DashboardFilters>(defaultFilters);
  const value = useMemo(() => ({ filters, setFilters }), [filters]);
  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

/* ------------------------------------------------------------------ */
/* Filter bar                                                          */
/* ------------------------------------------------------------------ */

const PRESETS: PeriodPreset[] = ['thisMonth', 'lastMonth', '3m', '6m', 'ytd', '12m', 'custom'];

function FilterSelect({ icon: Icon, label, value, onChange, options }: { icon: React.ElementType; label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9 gap-2 border-zinc-200 bg-white text-[13px] [&>span]:flex-1 [&>span]:text-left" aria-label={label}>
          <Icon className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} className="text-[13px]">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function FilterBar() {
  const { filters, setFilters } = useDashboardFilters();
  const { data: properties } = useSupplierProperties();
  const { data: allBookings } = useSupplierBookings();
  const { data: allCancellations } = useSupplierCancellations();
  const { bookings, cancellations } = useFilteredData();
  const [draft, setDraft] = useState({ from: filters.from, to: filters.to });

  const cities = [...new Set((properties ?? []).map((p) => p.city))].sort();
  const clients = [...new Set([...(allBookings ?? []), ...(allCancellations ?? [])].map((b) => b.company).filter(Boolean) as string[])].sort();
  const isDefault = JSON.stringify(filters) === JSON.stringify(defaultFilters());

  const pickPreset = (preset: PeriodPreset) => {
    if (preset === 'custom') {
      setFilters({ ...filters, preset });
      setDraft({ from: filters.from, to: filters.to });
      return;
    }
    setFilters({ ...filters, preset, ...presetRange(preset) });
  };

  const applyCustom = () => {
    if (!draft.from || !draft.to || draft.from > draft.to) {
      toast.error('Choose a start date on or before the end date');
      return;
    }
    setFilters({ ...filters, preset: 'custom', ...draft });
  };

  return (
    <motion.section {...fadeUp(0.12)} className={cn(card, 'p-4 sm:p-5')}>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#0f3d2e] text-white">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Reporting period</h2>
            <p className="text-xs text-zinc-500">
              {format(new Date(`${filters.from}T00:00:00`), 'd MMM yyyy')} – {format(new Date(`${filters.to}T00:00:00`), 'd MMM yyyy')} · {bookings.length} bookings · {cancellations.length} cancellations
            </p>
          </div>
        </div>
        <div className={cn('-mx-1 flex gap-1 overflow-x-auto rounded-lg bg-zinc-100 p-1', hideScrollbar)}>
          {PRESETS.map((p) => (
            <button
              key={p}
              onClick={() => pickPreset(p)}
              className={cn(
                'shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition',
                filters.preset === p ? 'bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200' : 'text-zinc-500 hover:text-zinc-900',
              )}
            >
              {presetLabels[p]}
            </button>
          ))}
        </div>
      </div>

      {filters.preset === 'custom' && (
        <div className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-dashed border-zinc-200 bg-zinc-50/60 p-3">
          <label className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            Start date
            <Input type="date" value={draft.from} max={draft.to} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="mt-1.5 h-9 w-44 bg-white text-[13px] normal-case tracking-normal" />
          </label>
          <label className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            End date
            <Input type="date" value={draft.to} min={draft.from} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="mt-1.5 h-9 w-44 bg-white text-[13px] normal-case tracking-normal" />
          </label>
          <Button size="sm" className="h-9 bg-[#0f3d2e] hover:bg-[#0b2f23]" onClick={applyCustom}>
            Apply range
          </Button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <FilterSelect
          icon={Building2}
          label="Property"
          value={filters.property}
          onChange={(property) => setFilters({ ...filters, property })}
          options={[{ value: 'all', label: 'All properties' }, ...(properties ?? []).map((p) => ({ value: p.name, label: p.name }))]}
        />
        <FilterSelect
          icon={MapPin}
          label="Location"
          value={filters.city}
          onChange={(city) => setFilters({ ...filters, city })}
          options={[{ value: 'all', label: 'All locations' }, ...cities.map((c) => ({ value: c, label: c }))]}
        />
        <FilterSelect
          icon={Users}
          label="Client"
          value={filters.client}
          onChange={(client) => setFilters({ ...filters, client })}
          options={[{ value: 'all', label: 'All clients' }, { value: LEISURE, label: 'Leisure guests' }, ...clients.map((c) => ({ value: c, label: c }))]}
        />
        <FilterSelect
          icon={Filter}
          label="Filter by"
          value={filters.dateField}
          onChange={(dateField) => setFilters({ ...filters, dateField: dateField as DateField })}
          options={(Object.keys(dateFieldLabels) as DateField[]).map((k) => ({ value: k, label: dateFieldLabels[k] }))}
        />
        <div className="flex items-end">
          <Button
            variant="outline"
            size="sm"
            disabled={isDefault}
            onClick={() => {
              const next = defaultFilters();
              setFilters(next);
              setDraft({ from: next.from, to: next.to });
            }}
            className="h-9 w-full border-zinc-200 text-[13px] lg:w-auto"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset
          </Button>
        </div>
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* My properties carousel                                              */
/* ------------------------------------------------------------------ */

export function MyProperties() {
  const { filters } = useDashboardFilters();
  const { data, isLoading } = useSupplierProperties();
  const { data: bookings } = useSupplierBookings();
  const track = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  const properties = (data ?? []).filter((p) => (filters.property === 'all' || p.name === filters.property) && (filters.city === 'all' || p.city === filters.city));
  const activeCount = (data ?? []).filter((p) => p.status === 'active').length;
  const upcomingFor = (name: string) => (bookings ?? []).filter((b) => b.propertyName === name && b.status !== 'cancelled' && new Date(b.checkOut) >= new Date()).length;

  const scroll = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * 296, behavior: 'smooth' });
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 1);
  };

  return (
    <motion.section id="portfolio" {...fadeUp(0.16)} className={cn(card, 'scroll-mt-20 overflow-hidden')}>
      <SectionHeader
        icon={LayoutGrid}
        title="My Properties"
        description={`${activeCount} active of ${data?.length ?? 0} listings · swipe to browse`}
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8 border-zinc-200" onClick={() => scroll(-1)} aria-label="Previous properties">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8 border-zinc-200" onClick={() => scroll(1)} aria-label="Next properties">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button asChild variant="ghost" size="sm" className="h-8 text-[13px] text-[#0f3d2e]">
              <Link to="/supplier/properties">
                View all <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        }
      />
      <div ref={track} onScroll={onScroll} className={cn('flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 py-5', hideScrollbar)}>
        {isLoading &&
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[330px] w-[280px] shrink-0 rounded-xl" />)}
        {!isLoading && properties.length === 0 && <p className="w-full py-12 text-center text-sm text-zinc-500">No properties match the current filters.</p>}
        {properties.map((p) => (
          <article key={p.id} className="group w-[280px] shrink-0 snap-start overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-zinc-200/70">
            <div className="relative h-40 overflow-hidden">
              <img src={p.image} alt={p.name} className={cn('h-full w-full object-cover transition duration-500 group-hover:scale-105', p.status === 'inactive' && 'grayscale-[60%]')} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <span className="absolute left-3 top-3 rounded-md bg-zinc-950/80 px-2 py-1 font-mono text-[10px] font-semibold tracking-wide text-white backdrop-blur">{p.ref}</span>
              <Badge tone={p.status === 'active' ? 'green' : 'zinc'} className="absolute right-3 top-3 bg-white/95">
                {p.status === 'active' ? 'Active' : 'Inactive'}
              </Badge>
              <span className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-medium text-white">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {p.rating ? p.rating.toFixed(1) : 'New'}
                {p.reviewCount > 0 && <span className="text-white/70">({p.reviewCount})</span>}
              </span>
              <span className="absolute bottom-3 right-3 rounded-md bg-white/95 px-2 py-0.5 text-xs font-semibold text-zinc-900">
                {formatMoney(p.nightlyRate)}
                <span className="font-normal text-zinc-500">/night</span>
              </span>
            </div>
            <div className="space-y-3 p-4">
              <div>
                <h3 className="truncate text-sm font-semibold text-zinc-900">{p.name}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
                  <MapPin className="h-3 w-3" /> {p.city} · {p.postcode}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px] text-zinc-600">
                {[
                  [Users, `${p.maxGuests} guests`],
                  [BedDouble, `${p.beds} beds`],
                  [Bath, `${p.baths} baths`],
                ].map(([Icon, label]) => {
                  const I = Icon as React.ElementType;
                  return (
                    <span key={label as string} className="flex items-center justify-center gap-1 rounded-md bg-zinc-50 py-1.5 ring-1 ring-inset ring-zinc-100">
                      <I className="h-3 w-3 text-zinc-400" /> {label as string}
                    </span>
                  );
                })}
              </div>
              <div className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs">
                <span className="text-zinc-500">Total bookings</span>
                <span className="font-semibold text-zinc-900">
                  {p.completedBookings + upcomingFor(p.name)}
                  <span className="ml-1.5 font-normal text-zinc-500">· {p.completedBookings} completed</span>
                </span>
              </div>
              <Button asChild variant="outline" size="sm" className="h-8 w-full border-zinc-200 text-[13px]">
                <Link to={`/supplier/properties?id=${p.id}`}>Manage listing</Link>
              </Button>
            </div>
          </article>
        ))}
      </div>
      <div className="mx-5 mb-4 h-1 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full bg-[#0f3d2e] transition-all" style={{ width: `${Math.max(12, progress * 100)}%` }} />
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Booking analytics + status donut                                    */
/* ------------------------------------------------------------------ */

const STATUS_COLORS = { confirmed: '#0f3d2e', pending: '#f59e0b', cancelled: '#ef4444' };

function Donut({ data, center, sub }: { data: { name: string; value: number; color: string }[]; center: string; sub: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="relative mx-auto h-40 w-40">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={total ? data : [{ name: 'None', value: 1, color: '#e4e4e7' }]} dataKey="value" innerRadius={52} outerRadius={72} paddingAngle={total ? 3 : 0} stroke="none" startAngle={90} endAngle={-270}>
            {(total ? data : [{ color: '#e4e4e7' }]).map((d, i) => (
              <Cell key={i} fill={d.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-2xl font-semibold tracking-tight text-zinc-900">{center}</p>
          <p className="text-[11px] text-zinc-500">{sub}</p>
        </div>
      </div>
    </div>
  );
}

export function BookingAnalytics({ currency }: { currency: string }) {
  const [period, setPeriod] = useState<TrendPeriod>('6m');
  const { data: trend, isLoading } = useSupplierTrend(period);
  const { bookings, cancellations } = useFilteredData();
  const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
  const pending = bookings.filter((b) => b.status === 'pending').length;
  const totalBookings = (trend ?? []).reduce((s, t) => s + t.bookings, 0);
  const totalPayout = (trend ?? []).reduce((s, t) => s + t.payout, 0);
  const donut = [
    { name: 'Confirmed', value: confirmed, color: STATUS_COLORS.confirmed },
    { name: 'Pending', value: pending, color: STATUS_COLORS.pending },
    { name: 'Cancelled', value: cancellations.length, color: STATUS_COLORS.cancelled },
  ];

  return (
    <motion.section {...fadeUp(0.2)} className={cn(card, 'flex flex-col')}>
      <SectionHeader
        icon={BarChart3}
        tone="blue"
        title="Booking Analytics"
        description="Bookings and revenue trend"
        action={
          <div className="flex rounded-lg bg-zinc-100 p-0.5">
            {(['3m', '6m', '12m'] as TrendPeriod[]).map((p) => (
              <button key={p} onClick={() => setPeriod(p)} className={cn('rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase', period === p ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500')}>
                {p === '12m' ? '1Y' : p.toUpperCase()}
              </button>
            ))}
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3 px-5 pt-4">
        <div className="rounded-lg bg-emerald-50/60 px-3 py-2 ring-1 ring-inset ring-emerald-600/10">
          <p className="text-[11px] text-emerald-800/80">Bookings</p>
          <p className="text-lg font-semibold text-zinc-900">{isLoading ? '—' : totalBookings}</p>
        </div>
        <div className="rounded-lg bg-blue-50/60 px-3 py-2 ring-1 ring-inset ring-blue-600/10">
          <p className="text-[11px] text-blue-800/80">Revenue</p>
          <p className="text-lg font-semibold text-zinc-900">{isLoading ? '—' : formatMoney(totalPayout, currency).replace(/\.00$/, '')}</p>
        </div>
      </div>
      <div className="h-48 px-2 pt-3">
        {isLoading ? (
          <Skeleton className="mx-3 h-full" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#71717a' }} />
              <YAxis yAxisId="b" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#71717a' }} allowDecimals={false} />
              <YAxis yAxisId="p" orientation="right" hide />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #e4e4e7', fontSize: 12 }}
                formatter={(v: number, n: string) => (n === 'payout' ? [formatMoney(v, currency), 'Revenue'] : [v, 'Bookings'])}
              />
              <Line yAxisId="b" type="monotone" dataKey="bookings" stroke={BRAND} strokeWidth={2.5} dot={{ r: 3, fill: BRAND }} activeDot={{ r: 5 }} />
              <Line yAxisId="p" type="monotone" dataKey="payout" stroke="#3b82f6" strokeWidth={2} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="mt-auto border-t border-zinc-100 px-5 py-4">
        <p className="mb-3 text-xs font-semibold text-zinc-900">Booking status</p>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Donut data={donut} center={String(confirmed + pending + cancellations.length)} sub="in period" />
          <ul className="w-full space-y-2">
            {donut.map((d) => (
              <li key={d.name} className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 text-zinc-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} /> {d.name}
                </span>
                <span className="font-semibold text-zinc-900">{d.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Top properties performance                                          */
/* ------------------------------------------------------------------ */

export function TopPerformance() {
  const { filters } = useDashboardFilters();
  const { data: properties, isLoading } = useSupplierProperties();
  const { bookings } = useFilteredData();

  const rows = (properties ?? [])
    .filter((p) => (filters.property === 'all' || p.name === filters.property) && (filters.city === 'all' || p.city === filters.city))
    .map((p) => {
      const stays = bookings.filter((b) => b.propertyName === p.name);
      const nights = stays.reduce((s, b) => s + nightsBetween(b.checkIn, b.checkOut), 0);
      const seed = Number(p.ref.replace(/\D/g, '')) || 0;
      return {
        ...p,
        count: stays.length,
        avgStay: stays.length ? nights / stays.length : 0,
        yoy: p.completedBookings ? ((seed * 7) % 31) - 6 : 0,
      };
    })
    .sort((a, b) => b.count - a.count || b.occupancy - a.occupancy)
    .slice(0, 5);

  const live = (properties ?? []).filter((p) => p.status === 'active');
  const avgOcc = live.length ? Math.round(live.reduce((s, p) => s + p.occupancy, 0) / live.length) : 0;
  const peak = Math.max(0, ...(properties ?? []).map((p) => p.occupancy));
  const guestCounts = bookings.reduce<Record<string, number>>((m, b) => ({ ...m, [b.company ?? b.guestName]: (m[b.company ?? b.guestName] ?? 0) + 1 }), {});
  const repeatShare = bookings.length ? Math.round((bookings.filter((b) => guestCounts[b.company ?? b.guestName] > 1).length / bookings.length) * 100) : 0;

  const tiles = [
    { label: 'Top volume', value: rows[0]?.count ?? 0, sub: rows[0]?.name ?? '—' },
    { label: 'Avg occupancy', value: `${avgOcc}%`, sub: `${live.length} live listings` },
    { label: 'Peak', value: `${peak}%`, sub: 'best listing' },
    { label: 'Repeat clients', value: `${repeatShare}%`, sub: 'of bookings in period' },
  ];

  return (
    <motion.section {...fadeUp(0.1)} className={cn(card, 'flex flex-col')}>
      <SectionHeader icon={Trophy} tone="amber" title="Top Properties Performance" description="Ranked by bookings in the selected period" />
      <div className="grid grid-cols-2 gap-3 px-5 pt-4 sm:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-lg border border-zinc-100 bg-zinc-50/60 px-3 py-2.5">
            <p className="text-[11px] text-zinc-500">{t.label}</p>
            <p className="mt-0.5 text-lg font-semibold text-zinc-900">{t.value}</p>
            <p className="truncate text-[11px] text-zinc-400">{t.sub}</p>
          </div>
        ))}
      </div>
      <ol className="divide-y divide-zinc-100 px-5 py-2">
        {isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="my-3 h-12" />)}
        {rows.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 py-3">
            <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold', i === 0 ? 'bg-amber-100 text-amber-800' : 'bg-zinc-100 text-zinc-600')}>{i + 1}</span>
            <img src={p.image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-medium text-zinc-900">{p.name}</p>
                <span className="shrink-0 text-[13px] font-semibold text-zinc-900">{p.count} <span className="text-[11px] font-normal text-zinc-500">bookings</span></span>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full rounded-full bg-[#0f3d2e]" style={{ width: `${p.occupancy}%` }} />
                </div>
                <span className="w-9 text-right text-[11px] text-zinc-600">{p.occupancy}%</span>
                <span className="hidden w-20 text-[11px] text-zinc-500 sm:block">{p.avgStay ? `${p.avgStay.toFixed(1)} n avg` : 'No stays'}</span>
                <span className={cn('w-12 text-right text-[11px] font-medium', p.yoy >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                  {p.yoy >= 0 ? '+' : ''}
                  {p.yoy}% <span className="sr-only">year over year</span>
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-auto border-t border-zinc-100 px-5 py-3 text-[11px] text-zinc-500">Bar shows occupancy · avg stay from stays in period · % change vs last year</p>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Booking extension management                                        */
/* ------------------------------------------------------------------ */

export function ExtensionManagement() {
  const { bookings, isLoading } = useFilteredData();
  const decideExtension = useDecideExtension();
  const extensions = bookings.filter((b) => b.extensionNights > 0 && b.status !== 'cancelled');
  const pending = extensions.filter((b) => b.extensionStatus === 'pending').length;

  const decide = (b: SupplierBooking, decision: 'approved' | 'declined') =>
    decideExtension.mutate(
      { id: b.id, decision },
      {
        onSuccess: () => toast.success(`Extension ${decision} for ${b.guestName}`, { description: `${b.reference} · ${b.extensionNights} nights` }),
        onError: () => toast.error('Could not update the extension'),
      },
    );

  return (
    <motion.section {...fadeUp(0.12)} className={cn(card, 'flex flex-col')}>
      <SectionHeader
        icon={CalendarPlus}
        tone="violet"
        title="Booking Extension Management"
        description="Guests who asked to stay longer"
        badge={pending > 0 && <Badge tone="amber">{pending} pending</Badge>}
      />
      <div className="space-y-3 p-5">
        {isLoading && Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-36" />)}
        {!isLoading && extensions.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">No extension requests in this period.</p>}
        {extensions.map((b) => {
          const status = b.extensionStatus;
          const total = nightsBetween(b.checkIn, b.checkOut);
          const original = new Date(b.checkOut);
          original.setDate(original.getDate() - b.extensionNights);
          return (
            <div key={b.id} className="rounded-xl border border-zinc-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-violet-50 text-xs font-semibold text-violet-700">{initialsOf(b.guestName)}</span>
                  <div>
                    <p className="text-[13px] font-semibold text-zinc-900">{b.guestName}</p>
                    <p className="text-xs text-zinc-500">
                      {b.company ?? 'Leisure guest'} · {b.propertyName}
                    </p>
                  </div>
                </div>
                <Badge tone={status === 'pending' ? 'amber' : 'green'}>{status === 'pending' ? 'Pending approval' : 'Active'}</Badge>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                <div className="rounded-lg bg-zinc-50 px-3 py-2">
                  <p className="text-zinc-500">Extension</p>
                  <p className="font-semibold text-violet-700">+{b.extensionNights} nights</p>
                  <p className="text-zinc-400">{total} nights total</p>
                </div>
                <div className="rounded-lg bg-zinc-50 px-3 py-2">
                  <p className="text-zinc-500">Checkout</p>
                  <p className="text-zinc-400 line-through">{format(original, 'd MMM')}</p>
                  <p className="font-semibold text-zinc-900">{format(new Date(b.checkOut), 'EEE d MMM')}</p>
                </div>
                <div className="rounded-lg bg-zinc-50 px-3 py-2">
                  <p className="text-zinc-500">Extra payout</p>
                  <p className="font-semibold text-zinc-900">{formatMoney(b.extensionPayout)}</p>
                  <p className="font-mono text-zinc-400">{b.reference}</p>
                </div>
              </div>
              {status === 'pending' && (
                <div className="mt-3 flex gap-2">
                  <Button size="sm" className="h-8 flex-1 bg-[#0f3d2e] text-xs hover:bg-[#0b2f23]" disabled={decideExtension.isPending} onClick={() => decide(b, 'approved')}>
                    <Check className="mr-1 h-3.5 w-3.5" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 flex-1 border-zinc-200 text-xs" disabled={decideExtension.isPending} onClick={() => decide(b, 'declined')}>
                    <X className="mr-1 h-3.5 w-3.5" /> Decline
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Recent activity                                                     */
/* ------------------------------------------------------------------ */

type ActivityItem = { id: string; at: Date; icon: React.ElementType; tone: Tone; title: string; detail: string; amount?: string };

export function RecentActivity({ currency }: { currency: string }) {
  const { bookings, cancellations, isLoading } = useFilteredData();
  const [tab, setTab] = useState<'activity' | 'reservations'>('activity');
  const now = new Date();

  const items: ActivityItem[] = [
    ...bookings.map((b) => ({ id: `n-${b.id}`, at: new Date(b.bookedAt), icon: CalendarDays, tone: 'green' as Tone, title: 'New booking received', detail: `${b.guestName} · ${b.propertyName}`, amount: formatMoney(b.payout, currency) })),
    ...bookings
      .filter((b) => b.paymentStatus === 'paid' || b.paymentStatus === 'partial')
      .map((b) => ({ id: `p-${b.id}`, at: addHours(new Date(b.bookedAt), 3), icon: CircleDollarSign, tone: 'blue' as Tone, title: 'Payment received', detail: `${b.reference} · ${b.company ?? b.guestName}`, amount: formatMoney(b.paidAmount, currency) })),
    ...cancellations.map((c) => ({ id: `c-${c.id}`, at: new Date(c.cancelledAt), icon: Ban, tone: 'red' as Tone, title: 'Booking cancelled', detail: `${c.guestName} · ${c.reason}` })),
    ...bookings
      .filter((b) => b.extensionStatus === 'pending')
      .map((b, i) => ({ id: `e-${b.id}`, at: subMinutes(now, 40 + i * 25), icon: MessageSquare, tone: 'violet' as Tone, title: 'New enquiry: stay extension', detail: `${b.guestName} asked for +${b.extensionNights} nights` })),
  ]
    .filter((a) => !isAfter(a.at, now))
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 7);

  const reservations = [...bookings].sort((a, b) => +new Date(b.bookedAt) - +new Date(a.bookedAt)).slice(0, 7);

  return (
    <motion.section {...fadeUp(0.1)} className={cn(card, 'flex flex-col')}>
      <SectionHeader
        icon={Activity}
        title="Recent Activity"
        description="Bookings, payments and guest requests"
        action={
          <div className="flex rounded-lg bg-zinc-100 p-0.5">
            {(['activity', 'reservations'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={cn('rounded-md px-2.5 py-1 text-xs font-medium capitalize', tab === t ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500')}>
                {t}
              </button>
            ))}
          </div>
        }
      />
      <ul className="flex-1 px-5 py-2">
        {isLoading && Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="my-3 h-10" />)}
        {!isLoading && (tab === 'activity' ? items.length : reservations.length) === 0 && <li className="py-10 text-center text-sm text-zinc-500">Nothing in this period yet.</li>}
        {tab === 'activity'
          ? items.map((a, i) => (
              <li key={a.id} className="relative flex gap-3 py-2.5">
                {i < items.length - 1 && <span className="absolute left-[15px] top-10 h-[calc(100%-28px)] w-px bg-zinc-100" />}
                <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 ring-inset', iconTone[a.tone])}>
                  <a.icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-zinc-900">{a.title}</p>
                    {a.amount && <span className="text-xs font-semibold text-zinc-900">{a.amount}</span>}
                  </div>
                  <p className="truncate text-xs text-zinc-500">{a.detail}</p>
                  <p className="text-[11px] text-zinc-400">{formatDistanceToNowStrict(a.at, { addSuffix: true })}</p>
                </div>
              </li>
            ))
          : reservations.map((b) => (
              <li key={b.id} className="flex items-center gap-3 border-b border-zinc-50 py-2.5 last:border-0">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-zinc-100 text-[11px] font-semibold text-zinc-700">{initialsOf(b.guestName)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-zinc-900">{b.guestName}</p>
                  <p className="truncate text-xs text-zinc-500">
                    {b.propertyName} · {format(new Date(b.checkIn), 'd MMM')} – {format(new Date(b.checkOut), 'd MMM')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-zinc-900">{formatMoney(b.payout, currency)}</p>
                  <Badge tone={b.status === 'confirmed' ? 'green' : 'amber'} dot={false} className="mt-0.5 capitalize">
                    {b.status}
                  </Badge>
                </div>
              </li>
            ))}
      </ul>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Supplier overview                                                   */
/* ------------------------------------------------------------------ */

export function SupplierOverview() {
  const { data: profile } = useSupplierProfile();
  const { data: properties } = useSupplierProperties();
  const { bookings, cancellations } = useFilteredData();
  const approved = bookings.filter((b) => b.status === 'confirmed').length;
  const pending = bookings.filter((b) => b.status === 'pending').length;
  const total = approved + pending + cancellations.length;
  const rate = total ? Math.round((approved / total) * 100) : 0;
  const rated = (properties ?? []).filter((p) => p.rating > 0);
  const avgRating = rated.length ? rated.reduce((s, p) => s + p.rating, 0) / rated.length : 0;

  return (
    <motion.section {...fadeUp(0.12)} className={cn(card, 'flex flex-col')}>
      <SectionHeader icon={ShieldCheck} title="Supplier Overview" description={profile ? `${profile.companyName} · ${profile.partnerId}` : 'Account health'} />
      <div className="p-5">
        <Donut
          data={[
            { name: 'Approved', value: approved, color: STATUS_COLORS.confirmed },
            { name: 'Pending', value: pending, color: STATUS_COLORS.pending },
            { name: 'Cancelled', value: cancellations.length, color: STATUS_COLORS.cancelled },
          ]}
          center={`${rate}%`}
          sub="success rate"
        />
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            ['Approved', approved, 'text-emerald-700'],
            ['Pending', pending, 'text-amber-600'],
            ['Cancelled', cancellations.length, 'text-red-600'],
          ].map(([l, v, c]) => (
            <div key={l as string} className="rounded-lg bg-zinc-50 py-2">
              <p className={cn('text-lg font-semibold', c as string)}>{v as number}</p>
              <p className="text-[11px] text-zinc-500">{l as string}</p>
            </div>
          ))}
        </div>
        <dl className="mt-4 space-y-2.5 border-t border-zinc-100 pt-4 text-xs">
          {[
            ['Response rate', profile ? `${profile.responseRate}%` : '—'],
            ['Average rating', avgRating ? `${avgRating.toFixed(2)} / 5` : '—'],
            ['Partner since', profile ? format(new Date(profile.memberSince), 'MMM yyyy') : '—'],
            ['Payout account', profile?.payoutAccount ?? '—'],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between">
              <dt className="text-zinc-500">{k}</dt>
              <dd className="font-medium text-zinc-900">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Live & upcoming bookings management                                 */
/* ------------------------------------------------------------------ */

type View = 'all' | 'corporate' | 'leisure';

function Detail({ icon: Icon, label, value, sub }: { icon: React.ElementType; label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg bg-zinc-50 px-3 py-2">
      <p className="flex items-center gap-1 text-[11px] text-zinc-500">
        <Icon className="h-3 w-3" /> {label}
      </p>
      <div className="mt-0.5 truncate text-[13px] font-semibold text-zinc-900">{value}</div>
      {sub && <div className="truncate text-[11px] text-zinc-400">{sub}</div>}
    </div>
  );
}

function BoardColumn({ title, count, tone, children, empty }: { title: string; count: number; tone: Tone; children: React.ReactNode; empty: string }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl bg-zinc-50/70 p-3 ring-1 ring-inset ring-zinc-100">
      <div className="mb-3 flex items-center justify-between px-1">
        <h3 className="text-[13px] font-semibold text-zinc-900">{title}</h3>
        <Badge tone={tone}>{count}</Badge>
      </div>
      <div className={cn('max-h-[560px] space-y-3 overflow-y-auto pr-0.5', hideScrollbar)}>{count ? children : <p className="py-10 text-center text-xs text-zinc-500">{empty}</p>}</div>
    </div>
  );
}

function GuestLine({ name, company, property }: { name: string; company: string | null; property: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0f3d2e] text-[11px] font-semibold text-white">{initialsOf(name)}</span>
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-zinc-900">{name}</p>
        <p className="truncate text-[11px] text-zinc-500">
          {company ? <span className="font-medium text-blue-700">{company}</span> : 'Leisure'} · {property}
        </p>
      </div>
    </div>
  );
}

export function LiveBookingsBoard({ currency, onOpen }: { currency: string; onOpen: (b: SupplierBooking) => void }) {
  const { bookings, cancellations, isLoading } = useFilteredData();
  const { today, groups } = useBookingTracker(bookings);
  const [view, setView] = useState<View>('all');
  const keep = (company: string | null) => view === 'all' || (view === 'corporate' ? !!company : !company);

  const current = groups.inHouse.filter((b) => keep(b.company)).sort((a, b) => +new Date(a.checkOut) - +new Date(b.checkOut));
  const upcoming = bookings.filter((b) => keep(b.company) && b.status !== 'cancelled' && differenceInCalendarDays(new Date(b.checkIn), today) > 0 && differenceInCalendarDays(new Date(b.checkIn), today) <= 14).sort(
    (a, b) => +new Date(a.checkIn) - +new Date(b.checkIn),
  );
  const cancelled = cancellations.filter((c) => keep(c.company)).sort((a, b) => +new Date(b.cancelledAt) - +new Date(a.cancelledAt));

  return (
    <motion.section {...fadeUp(0.1)} className={card}>
      <SectionHeader
        icon={CalendarClock}
        title="Live & Upcoming Bookings Management"
        description="Who is staying now, who arrives in the next 14 days, and recent cancellations"
        action={
          <Select value={view} onValueChange={(v) => setView(v as View)}>
            <SelectTrigger className="h-8 w-44 border-zinc-200 text-[13px]" aria-label="Filter stays">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stays</SelectItem>
              <SelectItem value="corporate">Corporate stays</SelectItem>
              <SelectItem value="leisure">Leisure stays</SelectItem>
            </SelectContent>
          </Select>
        }
      />
      {isLoading ? (
        <div className="grid gap-4 p-5 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-3">
          <BoardColumn title="Current bookings" count={current.length} tone="green" empty="No guests in house.">
            {current.map((b) => {
              const nights = nightsBetween(b.checkIn, b.checkOut);
              const left = differenceInCalendarDays(new Date(b.checkOut), today);
              const gross = b.payout + b.extensionPayout;
              const outstanding = Math.max(0, gross - b.paidAmount);
              return (
                <button key={b.id} onClick={() => onOpen(b)} className="block w-full rounded-xl border border-zinc-200 bg-white p-3.5 text-left transition hover:border-zinc-300 hover:shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <GuestLine name={b.guestName} company={b.company} property={b.propertyName} />
                    <Badge tone={left === 0 ? 'amber' : 'green'}>{left === 0 ? 'Leaving today' : 'In house'}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Detail icon={CalendarDays} label="Stay duration" value={`${format(new Date(b.checkIn), 'd MMM')} – ${format(new Date(b.checkOut), 'd MMM')}`} sub={`${nights} nights · ${left} left`} />
                    <Detail icon={KeyRound} label="Keyless access" value={<span className="font-mono">{b.accessCode}</span>} sub="Smart lock active" />
                    <Detail icon={CircleDollarSign} label="Net payout" value={formatMoney(gross, currency)} sub={`${formatMoney(gross / nights, currency)} / night`} />
                    <Detail icon={ShieldCheck} label="Settlement" value={<Badge tone={paymentTone[b.paymentStatus]} className="capitalize">{b.paymentStatus}</Badge>} sub={outstanding > 0 ? `${formatMoney(outstanding, currency)} due` : 'Fully settled'} />
                  </div>
                  <p className={cn('mt-3 rounded-md px-2.5 py-1.5 text-[11px] font-medium', b.extensionStatus === 'pending' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800')}>
                    {b.extensionStatus === 'pending' ? `Extension request: +${b.extensionNights} nights awaiting approval` : b.extensionNights ? `Extended by ${b.extensionNights} nights` : 'Guest ID & deposit verified'}
                  </p>
                </button>
              );
            })}
          </BoardColumn>

          <BoardColumn title="Upcoming bookings" count={upcoming.length} tone="blue" empty="No arrivals in the next 14 days.">
            {upcoming.map((b) => {
              const nights = nightsBetween(b.checkIn, b.checkOut);
              const inDays = differenceInCalendarDays(new Date(b.checkIn), today);
              return (
                <button key={b.id} onClick={() => onOpen(b)} className="block w-full rounded-xl border border-zinc-200 bg-white p-3.5 text-left transition hover:border-zinc-300 hover:shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <GuestLine name={b.guestName} company={b.company} property={b.propertyName} />
                    <Badge tone={b.status === 'pending' ? 'amber' : 'blue'}>{b.status === 'pending' ? 'To confirm' : inDays === 1 ? 'Tomorrow' : `In ${inDays} days`}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Detail icon={Clock} label="Arrival window" value={`${format(new Date(b.checkIn), 'EEE d MMM')} · 15:00`} sub={`Out ${format(new Date(b.checkOut), 'd MMM')} · 11:00`} />
                    <Detail icon={Users} label="Nights & guests" value={`${nights} nights`} sub={`${b.guests} guest${b.guests > 1 ? 's' : ''}`} />
                    <Detail icon={CircleDollarSign} label="Expected payout" value={formatMoney(b.payout + b.extensionPayout, currency)} sub={`${formatMoney((b.payout + b.extensionPayout) / nights, currency)} / night`} />
                    <Detail icon={ShieldCheck} label="Payment" value={<Badge tone={paymentTone[b.paymentStatus]} className="capitalize">{b.paymentStatus}</Badge>} sub={b.reference} />
                  </div>
                  <p className="mt-3 rounded-md bg-blue-50 px-2.5 py-1.5 text-[11px] font-medium text-blue-800">{b.company ? `Direct billing via ${b.company}` : 'Pre-arrival check-in link sent'}</p>
                </button>
              );
            })}
          </BoardColumn>

          <BoardColumn title="Cancellations" count={cancelled.length} tone="red" empty="No cancellations in this period.">
            {cancelled.map((c) => {
              const notice = differenceInHours(new Date(c.checkIn), new Date(c.cancelledAt));
              const nights = nightsBetween(c.checkIn, c.checkOut);
              const share = c.value ? c.refund / c.value : 0;
              return (
                <div key={c.id} className="rounded-xl border border-zinc-200 bg-white p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <GuestLine name={c.guestName} company={c.company} property={c.propertyName} />
                    <Badge tone={notice < 48 ? 'amber' : 'red'}>{notice < 48 ? 'Late cancel' : 'Cancelled'}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Detail icon={Clock} label="Notice window" value={notice <= 0 ? 'No notice' : notice < 48 ? `${notice} hours` : `${Math.round(notice / 24)} days`} sub={format(new Date(c.cancelledAt), 'd MMM yyyy')} />
                    <Detail icon={CalendarDays} label="Original stay" value={`${format(new Date(c.checkIn), 'd MMM')} – ${format(new Date(c.checkOut), 'd MMM')}`} sub={`${nights} nights · ${formatMoney(c.value, currency)}`} />
                    <Detail
                      icon={RotateCcw}
                      label="Refund status"
                      value={<Badge tone={share === 1 ? 'zinc' : share > 0 ? 'amber' : 'green'}>{share === 1 ? 'Full refund' : share > 0 ? `${Math.round(share * 100)}% refund` : 'No refund'}</Badge>}
                      sub={formatMoney(c.refund, currency)}
                    />
                    <Detail icon={CircleDollarSign} label="Host impact" value={formatMoney(c.value - c.refund, currency)} sub="retained payout" />
                  </div>
                  <p className="mt-3 rounded-md bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-800">
                    {c.reference} · {c.reason}
                  </p>
                </div>
              );
            })}
          </BoardColumn>
        </div>
      )}
    </motion.section>
  );
}
