import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  ArrowDownUp,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  MessageSquare,
  MoreHorizontal,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { SupplierLayout } from '@/components/supplier/SupplierLayout';
import { Badge, BookingSheet, CardHeader, LiveDot } from '@/components/supplier/shared';
import { card, downloadBookingsCsv, fadeUp, initialsOf, matchesQuery, matrixTiles, paymentTone, stayStatus } from '@/components/supplier/helpers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  formatMoney,
  nightsBetween,
  useBookingTracker,
  useSupplierBookings,
  useSupplierProfile,
  type PaymentStatus,
  type SupplierBooking,
  type TrackerKey,
} from '@/hooks/useSupplier';
import { cn } from '@/lib/utils';

type SortKey = 'checkIn-asc' | 'checkIn-desc' | 'payout-desc' | 'bookedAt-desc';

const sortLabels: Record<SortKey, string> = {
  'checkIn-asc': 'Check-in · soonest',
  'checkIn-desc': 'Check-in · latest',
  'payout-desc': 'Payout · highest',
  'bookedAt-desc': 'Recently booked',
};

const sorters: Record<SortKey, (a: SupplierBooking, b: SupplierBooking) => number> = {
  'checkIn-asc': (a, b) => a.checkIn.localeCompare(b.checkIn),
  'checkIn-desc': (a, b) => b.checkIn.localeCompare(a.checkIn),
  'payout-desc': (a, b) => b.payout + b.extensionPayout - (a.payout + a.extensionPayout),
  'bookedAt-desc': (a, b) => b.bookedAt.localeCompare(a.bookedAt),
};

const PAGE_SIZE = 8;
const columns = ['Booking', 'Guest', 'Property', 'Stay dates', 'Stay progress', 'Payout', 'Settlement', ''];

export default function SupplierBookings() {
  const { data: bookings, isLoading } = useSupplierBookings();
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const { today, groups } = useBookingTracker(bookings);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [tab, setTab] = useState<TrackerKey>('all');
  const [property, setProperty] = useState('all');
  const [payment, setPayment] = useState<'all' | PaymentStatus>('all');
  const [sort, setSort] = useState<SortKey>('checkIn-asc');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<SupplierBooking | null>(null);

  const urlQuery = params.get('q') ?? '';
  const typedQuery = useRef<string | null>(null);
  useEffect(() => {
    const typed = typedQuery.current === urlQuery;
    typedQuery.current = null;
    setQuery(urlQuery);
    if (urlQuery && !typed) {
      setTab('all');
      setPayment('all');
      setProperty('all');
    }
  }, [urlQuery]);

  const updateQuery = (value: string) => {
    setQuery(value);
    typedQuery.current = value;
    setParams(value ? { q: value } : {}, { replace: true });
  };

  const properties = useMemo(() => [...new Set(groups.all.map((b) => b.propertyName))].sort(), [groups.all]);

  const rows = useMemo(
    () =>
      groups[tab]
        .filter((b) => matchesQuery(b, query))
        .filter((b) => property === 'all' || b.propertyName === property)
        .filter((b) => payment === 'all' || b.paymentStatus === payment)
        .sort(sorters[sort]),
    [groups, tab, query, property, payment, sort],
  );

  useEffect(() => setPage(0), [tab, query, property, payment, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const all = groups.all;
  const gross = all.reduce((n, b) => n + b.payout + b.extensionPayout, 0);
  const settled = all.reduce((n, b) => n + (b.paymentStatus === 'refunded' ? 0 : b.paidAmount), 0);
  const outstanding = all.reduce((n, b) => n + (b.paymentStatus === 'pending' || b.paymentStatus === 'partial' ? b.payout + b.extensionPayout - b.paidAmount : 0), 0);
  const nights = all.reduce((n, b) => n + nightsBetween(b.checkIn, b.checkOut), 0);
  const extension = all.reduce((n, b) => n + b.extensionPayout, 0);

  const summary = [
    { label: 'Active bookings', value: all.length, hint: `${groups.inHouse.length} in house now` },
    { label: 'Gross payout', value: formatMoney(gross, currency), hint: 'incl. extensions' },
    { label: 'Settled', value: formatMoney(settled, currency), hint: `${gross ? Math.round((settled / gross) * 100) : 0}% of gross` },
    { label: 'Outstanding', value: formatMoney(outstanding, currency), hint: 'pending + partial' },
    { label: 'Avg. length of stay', value: `${all.length ? (nights / all.length).toFixed(1) : '0'} nights`, hint: `${nights} nights booked` },
    { label: 'Extension revenue', value: formatMoney(extension, currency), hint: `${groups.extended.length} extended stays` },
  ];

  const filtersActive = query || property !== 'all' || payment !== 'all' || tab !== 'all';
  const resetFilters = () => {
    updateQuery('');
    setTab('all');
    setProperty('all');
    setPayment('all');
  };

  return (
    <SupplierLayout title="Bookings">
      <div className="mx-auto max-w-[1480px] space-y-6">
        <motion.div {...fadeUp(0)} className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Bookings</h1>
            <p className="mt-1 text-sm text-zinc-500">Every reservation across your portfolio — track stays, settlements and guest contact in one place.</p>
          </div>
          <Button variant="outline" size="sm" className="h-9" disabled={!rows.length} onClick={() => downloadBookingsCsv(rows, `bookings-${tab}-${format(today, 'yyyy-MM-dd')}.csv`)}>
            <Download className="mr-2 h-4 w-4" /> Export {rows.length ? `${rows.length} rows` : ''}
          </Button>
        </motion.div>

        <motion.div {...fadeUp(0.05)} className={cn(card, 'grid grid-cols-2 divide-zinc-100 md:grid-cols-3 xl:grid-cols-6 xl:divide-x')}>
          {summary.map((s) => (
            <div key={s.label} className="border-b border-zinc-100 px-5 py-4 xl:border-b-0">
              <p className="text-xs font-medium text-zinc-500">{s.label}</p>
              {isLoading ? <Skeleton className="mt-2 h-6 w-24" /> : <p className="mt-1.5 text-lg font-semibold tabular-nums tracking-tight text-zinc-900">{s.value}</p>}
              <p className="mt-0.5 text-[11px] text-zinc-400">{s.hint}</p>
            </div>
          ))}
        </motion.div>

        <motion.section {...fadeUp(0.1)} className={card}>
          <CardHeader title="All reservations" badge={<LiveDot />} description={`${rows.length} of ${all.length} bookings · updated every 30 seconds`} />

          <div className="flex gap-1 overflow-x-auto border-b border-zinc-100 px-5">
            {matrixTiles.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  'relative flex shrink-0 items-center gap-2 px-2.5 py-3 text-[13px] font-medium transition-colors',
                  tab === t.key ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900',
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.color }} />
                {t.label}
                <span className={cn('rounded px-1.5 text-[11px] tabular-nums', tab === t.key ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600')}>{groups[t.key].length}</span>
                {tab === t.key && <motion.span layoutId="bookings-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-zinc-900" />}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 px-5 py-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input value={query} onChange={(e) => updateQuery(e.target.value)} placeholder="Search reference, guest, property, city or postcode" className="h-9 pl-8 text-sm" />
            </div>
            <Select value={property} onValueChange={setProperty}>
              <SelectTrigger className="h-9 w-[190px] text-sm">
                <SelectValue placeholder="Property" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All properties</SelectItem>
                {properties.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={payment} onValueChange={(v) => setPayment(v as typeof payment)}>
              <SelectTrigger className="h-9 w-[150px] text-sm">
                <SelectValue placeholder="Settlement" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All settlements</SelectItem>
                {(['paid', 'partial', 'pending', 'refunded'] as const).map((p) => (
                  <SelectItem key={p} value={p} className="capitalize">
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger className="h-9 w-[180px] text-sm">
                <ArrowDownUp className="mr-1.5 h-3.5 w-3.5 text-zinc-400" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(sortLabels) as SortKey[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {sortLabels[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {filtersActive && (
              <Button variant="ghost" size="sm" className="h-9 text-zinc-500" onClick={resetFilters}>
                <X className="mr-1 h-3.5 w-3.5" /> Reset
              </Button>
            )}
          </div>

          <ul className="divide-y divide-zinc-100 border-t border-zinc-100 md:hidden">
            {isLoading
              ? [...Array(4)].map((_, i) => (
                  <li key={i} className="px-5 py-4">
                    <Skeleton className="h-14 w-full" />
                  </li>
                ))
              : visible.map((b) => {
                  const s = stayStatus(b, today);
                  return (
                    <li key={b.id}>
                      <button type="button" onClick={() => setSelected(b)} className="w-full px-5 py-4 text-left active:bg-zinc-50">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-zinc-900">{b.guestName}</p>
                            <p className="truncate text-xs text-zinc-500">
                              {b.propertyName} · {b.propertyCity}
                            </p>
                          </div>
                          <p className="shrink-0 font-semibold tabular-nums text-zinc-900">{formatMoney(b.payout + b.extensionPayout, currency)}</p>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                          <span className="font-mono text-zinc-700">{b.reference}</span>
                          <span className="tabular-nums">
                            {format(new Date(b.checkIn), 'd MMM')} → {format(new Date(b.checkOut), 'd MMM')}
                          </span>
                          <Badge tone={s.tone}>{s.label}</Badge>
                          <Badge tone={paymentTone[b.paymentStatus]} className="capitalize">
                            {b.paymentStatus}
                          </Badge>
                        </div>
                      </button>
                    </li>
                  );
                })}
            {!isLoading && visible.length === 0 && <li className="px-5 py-12 text-center text-sm text-zinc-500">No bookings match these filters</li>}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1040px] text-sm [&_td]:whitespace-nowrap">
              <thead>
                <tr className="border-y border-zinc-100 bg-zinc-50/80 text-left text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  {columns.map((c) => (
                    <th key={c} className="px-4 py-2.5 font-medium first:pl-5">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {isLoading ? (
                  [...Array(6)].map((_, i) => (
                    <tr key={i}>
                      {columns.map((c) => (
                        <td key={c} className="px-5 py-4">
                          <Skeleton className="h-4 w-full max-w-[120px]" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : visible.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className="px-5 py-16 text-center">
                      <CalendarX2 className="mx-auto h-8 w-8 text-zinc-300" />
                      <p className="mt-3 text-sm font-medium text-zinc-900">No bookings match these filters</p>
                      <p className="mt-1 text-xs text-zinc-500">Try a different tab, property or search term.</p>
                      {filtersActive && (
                        <Button variant="outline" size="sm" className="mt-4" onClick={resetFilters}>
                          Reset filters
                        </Button>
                      )}
                    </td>
                  </tr>
                ) : (
                  visible.map((b) => {
                    const s = stayStatus(b, today);
                    return (
                      <tr key={b.id} onClick={() => setSelected(b)} className="cursor-pointer transition-colors hover:bg-zinc-50/80">
                        <td className="px-4 py-3.5">
                          <p className="font-mono text-[13px] font-medium text-zinc-900">{b.reference}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-400">Booked {format(new Date(b.bookedAt), 'd MMM')}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-semibold text-zinc-700">{initialsOf(b.guestName)}</span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-zinc-900">{b.guestName}</p>
                              <p className="truncate text-xs text-zinc-500">
                                {b.guests} guest{b.guests > 1 ? 's' : ''} · {b.guestEmail}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-zinc-900">{b.propertyName}</p>
                          <p className="text-xs text-zinc-500">
                            {b.propertyCity} · {b.propertyPostcode}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          <p className="text-zinc-900">
                            {format(new Date(b.checkIn), 'd MMM')} → {format(new Date(b.checkOut), 'd MMM yyyy')}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {s.nights} nights{b.extensionNights ? ` · +${b.extensionNights} extended` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge tone={s.tone}>{s.label}</Badge>
                          <div className="mt-2 flex items-center gap-2">
                            <div className="h-1 w-24 overflow-hidden rounded-full bg-zinc-100">
                              <div className={cn('h-full rounded-full', s.bar)} style={{ width: `${(s.elapsed / Math.max(s.nights, 1)) * 100}%` }} />
                            </div>
                            <span className="text-[11px] tabular-nums text-zinc-400">
                              {s.elapsed}/{s.nights}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          <p className="font-semibold text-zinc-900">{formatMoney(b.payout + b.extensionPayout, currency)}</p>
                          {b.paymentStatus === 'partial' && <p className="text-[11px] text-zinc-500">{formatMoney(b.paidAmount, currency)} received</p>}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge tone={paymentTone[b.paymentStatus]} className="capitalize">
                            {b.paymentStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Actions for ${b.reference}`}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44 font-sans">
                              <DropdownMenuItem onSelect={() => setSelected(b)}>
                                <Eye className="mr-2 h-4 w-4" /> View booking
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <a href={`mailto:${b.guestEmail}?subject=${encodeURIComponent(`Your stay ${b.reference}`)}`}>
                                  <MessageSquare className="mr-2 h-4 w-4" /> Message guest
                                </a>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() =>
                                  navigator.clipboard
                                    .writeText(b.reference)
                                    .then(() => toast.success(`Copied ${b.reference}`))
                                    .catch(() => toast.error('Could not copy to clipboard'))
                                }
                              >
                                <Copy className="mr-2 h-4 w-4" /> Copy reference
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">
            <span className="tabular-nums">
              {rows.length ? `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, rows.length)} of ${rows.length}` : 'No results'}
            </span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-2 tabular-nums">
                Page {page + 1} of {pages}
              </span>
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </motion.section>
      </div>

      <BookingSheet booking={selected} currency={currency} today={today} onClose={() => setSelected(null)} />
    </SupplierLayout>
  );
}
