import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { differenceInCalendarDays, format } from 'date-fns';
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  CalendarCheck,
  LayoutGrid,
  List,
  Loader2,
  MapPin,
  Plus,
  Search,
  Star,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { SupplierLayout } from '@/components/supplier/SupplierLayout';
import { Badge, CardHeader } from '@/components/supplier/shared';
import { BRAND, card, fadeUp } from '@/components/supplier/helpers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  formatMoney,
  useBookingTracker,
  useCreateProperties,
  useSupplierBookings,
  useSupplierProfile,
  useSupplierProperties,
  useUpdateProperty,
  type NewSupplierProperty,
  type PropertyStatus,
  type SupplierBooking,
  type SupplierProperty,
} from '@/hooks/useSupplier';
import { cn } from '@/lib/utils';

type SortKey = 'occupancy' | 'rating' | 'rate' | 'name';
const sortLabels: Record<SortKey, string> = { occupancy: 'Occupancy', rating: 'Rating', rate: 'Nightly rate', name: 'Name A–Z' };
const sorters: Record<SortKey, (a: SupplierProperty, b: SupplierProperty) => number> = {
  occupancy: (a, b) => b.occupancy - a.occupancy,
  rating: (a, b) => b.rating - a.rating,
  rate: (a, b) => b.nightlyRate - a.nightlyRate,
  name: (a, b) => a.name.localeCompare(b.name),
};

const money = (v: number, currency: string) => formatMoney(v, currency).replace(/\.00$/, '');

function StatusPill({ status }: { status: PropertyStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-white/95 px-1.5 py-0.5 text-[11px] font-medium text-zinc-700 shadow-sm">
      <span className={cn('h-1.5 w-1.5 rounded-full', status === 'active' ? 'bg-emerald-500' : 'bg-zinc-400')} />
      {status === 'active' ? 'Live' : 'Paused'}
    </span>
  );
}

function OccupancyBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: BRAND }} />
      </div>
      <span className="text-xs tabular-nums text-zinc-700">{value}%</span>
    </div>
  );
}

function Rating({ p }: { p: SupplierProperty }) {
  return p.reviewCount ? (
    <span className="flex items-center gap-1 font-medium text-zinc-900">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {p.rating.toFixed(1)}
      <span className="font-normal text-zinc-400">({p.reviewCount})</span>
    </span>
  ) : (
    <span className="text-zinc-400">No reviews yet</span>
  );
}

export default function SupplierProperties() {
  const { data: properties, isLoading } = useSupplierProperties();
  const { data: bookings } = useSupplierBookings();
  const { data: profile } = useSupplierProfile();
  const currency = profile?.currency ?? 'GBP';
  const { today, groups } = useBookingTracker(bookings);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [status, setStatus] = useState<'all' | PropertyStatus>('all');
  const [city, setCity] = useState('all');
  const [sort, setSort] = useState<SortKey>('occupancy');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const list = properties ?? [];
  const selected = list.find((p) => p.id === params.get('id')) ?? null;
  const creating = params.get('new') === '1';
  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  const cities = [...new Set(list.map((p) => p.city))].sort();
  const bookingsFor = (name: string) => groups.all.filter((b) => b.propertyName === name);

  const q = query.trim().toLowerCase();
  const rows = list
    .filter((p) => !q || [p.name, p.city, p.postcode].some((v) => v.toLowerCase().includes(q)))
    .filter((p) => status === 'all' || p.status === status)
    .filter((p) => city === 'all' || p.city === city)
    .sort(sorters[sort]);

  const live = list.filter((p) => p.status === 'active');
  const reviews = list.reduce((n, p) => n + p.reviewCount, 0);
  const summary = [
    { label: 'Total listings', value: list.length, hint: `${cities.length} cities` },
    { label: 'Live', value: live.length, hint: 'accepting bookings' },
    { label: 'Paused', value: list.length - live.length, hint: 'hidden from guests' },
    { label: 'Avg. occupancy', value: `${live.length ? Math.round(live.reduce((n, p) => n + p.occupancy, 0) / live.length) : 0}%`, hint: 'live listings' },
    { label: 'Guest rating', value: reviews ? (list.reduce((n, p) => n + p.rating * p.reviewCount, 0) / reviews).toFixed(2) : '—', hint: `${reviews} reviews` },
    { label: 'Avg. nightly rate', value: list.length ? money(list.reduce((n, p) => n + p.nightlyRate, 0) / list.length, currency) : '—', hint: 'across portfolio' },
  ];

  return (
    <SupplierLayout title="Properties">
      <div className="mx-auto max-w-[1480px] space-y-6">
        <motion.div {...fadeUp(0)} className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Properties</h1>
            <p className="mt-1 text-sm text-zinc-500">Manage listings, availability status and pricing across your portfolio.</p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm" className="h-9">
              <Link to="/supplier/bulk-upload">
                <UploadCloud className="mr-2 h-4 w-4" /> Bulk upload
              </Link>
            </Button>
            <Button size="sm" className="h-9 text-white hover:opacity-90" style={{ backgroundColor: BRAND }} onClick={() => setParam('new', '1')}>
              <Plus className="mr-2 h-4 w-4" /> Add property
            </Button>
          </div>
        </motion.div>

        <motion.div {...fadeUp(0.05)} className={cn(card, 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 xl:divide-x xl:divide-zinc-100')}>
          {summary.map((s) => (
            <div key={s.label} className="border-b border-zinc-100 px-5 py-4 xl:border-b-0">
              <p className="text-xs font-medium text-zinc-500">{s.label}</p>
              {isLoading ? <Skeleton className="mt-2 h-6 w-16" /> : <p className="mt-1.5 text-lg font-semibold tabular-nums tracking-tight text-zinc-900">{s.value}</p>}
              <p className="mt-0.5 text-[11px] text-zinc-400">{s.hint}</p>
            </div>
          ))}
        </motion.div>

        <motion.section {...fadeUp(0.1)} className={card}>
          <CardHeader title="Listings" description={`${rows.length} of ${list.length} properties`} />
          <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 px-5 py-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, city or postcode" className="h-9 pl-8 text-sm" />
            </div>
            <div className="flex rounded-md border border-zinc-200 p-0.5">
              {(['all', 'active', 'inactive'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={cn('rounded px-2.5 py-1 text-xs font-medium transition-colors', status === s ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:text-zinc-900')}
                >
                  {s === 'all' ? 'All' : s === 'active' ? 'Live' : 'Paused'}
                </button>
              ))}
            </div>
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger className="h-9 w-[150px] text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All cities</SelectItem>
                {cities.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger className="h-9 w-[160px] text-sm">
                <span className="mr-1 text-zinc-400">Sort:</span>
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
            <div className="ml-auto flex rounded-md border border-zinc-200 p-0.5">
              {([['grid', LayoutGrid], ['list', List]] as const).map(([v, Icon]) => (
                <button
                  key={v}
                  type="button"
                  aria-label={`${v} view`}
                  onClick={() => setView(v)}
                  className={cn('rounded p-1.5 transition-colors', view === v ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:text-zinc-900')}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-72 rounded-lg" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <Building2 className="mx-auto h-8 w-8 text-zinc-300" />
              <p className="mt-3 text-sm font-medium text-zinc-900">No properties match these filters</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setQuery('');
                  setStatus('all');
                  setCity('all');
                }}
              >
                Reset filters
              </Button>
            </div>
          ) : view === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
              {rows.map((p, i) => {
                const upcoming = bookingsFor(p.name).filter((b) => new Date(b.checkIn) > today).length;
                return (
                  <motion.article
                    key={p.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 * i }}
                    className="group flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white transition-shadow hover:shadow-md"
                  >
                    <button type="button" onClick={() => setParam('id', p.id)} className="relative aspect-[16/10] overflow-hidden bg-zinc-100 text-left">
                      <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                      <div className="absolute left-2.5 top-2.5">
                        <StatusPill status={p.status} />
                      </div>
                      <span className="absolute bottom-2.5 right-2.5 rounded-md bg-zinc-900/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white backdrop-blur">
                        {money(p.nightlyRate, currency)}
                        <span className="font-normal text-white/70"> / night</span>
                      </span>
                    </button>
                    <div className="flex flex-1 flex-col p-3.5">
                      <h3 className="truncate text-sm font-semibold text-zinc-900">{p.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
                        <MapPin className="h-3 w-3" /> {p.city} · {p.postcode}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <Rating p={p} />
                        <OccupancyBar value={p.occupancy} />
                      </div>
                      <div className="mt-3 flex items-center gap-3 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
                        <span className="flex items-center gap-1" title="Max guests">
                          <Users className="h-3.5 w-3.5" /> {p.maxGuests}
                        </span>
                        <span className="flex items-center gap-1" title="Bedrooms">
                          <BedDouble className="h-3.5 w-3.5" /> {p.beds}
                        </span>
                        <span className="flex items-center gap-1" title="Bathrooms">
                          <Bath className="h-3.5 w-3.5" /> {p.baths}
                        </span>
                        <span className="flex items-center gap-1" title="Upcoming bookings">
                          <CalendarCheck className="h-3.5 w-3.5" /> {upcoming}
                        </span>
                        <button type="button" onClick={() => setParam('id', p.id)} className="ml-auto inline-flex items-center gap-0.5 font-medium text-zinc-900 hover:text-emerald-700">
                          Manage <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-sm">
                <thead>
                  <tr className="border-b border-zinc-100 bg-zinc-50/80 text-left text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    {['Property', 'Capacity', 'Nightly rate', 'Occupancy', 'Rating', 'Bookings', 'Status', ''].map((c) => (
                      <th key={c} className="px-5 py-2.5 font-medium">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {rows.map((p) => {
                    const count = bookingsFor(p.name).length;
                    return (
                      <tr key={p.id} className="transition-colors hover:bg-zinc-50/80">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <img src={p.image} alt="" className="h-10 w-14 rounded-md object-cover" />
                            <div>
                              <p className="font-medium text-zinc-900">{p.name}</p>
                              <p className="text-xs text-zinc-500">
                                {p.city} · {p.postcode}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-xs text-zinc-600">
                          {p.maxGuests} guests · {p.beds} bd · {p.baths} ba
                        </td>
                        <td className="px-5 py-3 font-semibold tabular-nums text-zinc-900">{money(p.nightlyRate, currency)}</td>
                        <td className="px-5 py-3">
                          <OccupancyBar value={p.occupancy} />
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <Rating p={p} />
                        </td>
                        <td className="px-5 py-3 tabular-nums text-zinc-700">{count}</td>
                        <td className="px-5 py-3">
                          <Badge tone={p.status === 'active' ? 'green' : 'zinc'}>{p.status === 'active' ? 'Live' : 'Paused'}</Badge>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Button variant="outline" size="sm" className="h-8" onClick={() => setParam('id', p.id)}>
                            Manage
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.section>
      </div>

      <ManageSheet property={selected} bookings={selected ? bookingsFor(selected.name) : []} currency={currency} today={today} onClose={() => setParam('id', null)} />
      <AddPropertySheet open={creating} onClose={() => setParam('new', null)} />
    </SupplierLayout>
  );
}

function ManageSheet({
  property,
  bookings,
  currency,
  today,
  onClose,
}: {
  property: SupplierProperty | null;
  bookings: SupplierBooking[];
  currency: string;
  today: Date;
  onClose: () => void;
}) {
  const update = useUpdateProperty();
  const [rate, setRate] = useState('');
  const propertyId = property?.id;
  useEffect(() => setRate(''), [propertyId]);
  const upcoming = bookings.filter((b) => new Date(b.checkOut) > today).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const revenue = bookings.reduce((n, b) => n + b.payout + b.extensionPayout, 0);

  const save = (patch: Parameters<typeof update.mutate>[0]['patch'], message: string) =>
    property &&
    update.mutate(
      { id: property.id, patch },
      { onSuccess: () => toast.success(message), onError: (e) => toast.error(e instanceof Error ? e.message : 'Update failed') },
    );

  return (
    <Sheet
      open={!!property}
      onOpenChange={(open) => {
        if (!open) onClose();
        else setRate('');
      }}
    >
      <SheetContent className="w-full overflow-y-auto p-0 font-sans sm:max-w-lg">
        {property && (
          <>
            <img src={property.image} alt={property.name} className="aspect-[16/8] w-full object-cover" />
            <div className="space-y-6 p-6">
              <SheetHeader className="text-left">
                <div className="flex items-center gap-2">
                  <SheetTitle className="font-sans">{property.name}</SheetTitle>
                  <Badge tone={property.status === 'active' ? 'green' : 'zinc'}>{property.status === 'active' ? 'Live' : 'Paused'}</Badge>
                </div>
                <SheetDescription className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {property.city} · {property.postcode}
                </SheetDescription>
              </SheetHeader>

              <div className="grid grid-cols-3 divide-x divide-zinc-100 rounded-lg border border-zinc-200">
                {[
                  ['Occupancy', `${property.occupancy}%`],
                  ['Rating', property.reviewCount ? property.rating.toFixed(1) : '—'],
                  ['Booked revenue', money(revenue, currency)],
                ].map(([k, v]) => (
                  <div key={k} className="px-3 py-3 text-center">
                    <p className="text-[11px] text-zinc-500">{k}</p>
                    <p className="mt-0.5 text-base font-semibold tabular-nums text-zinc-900">{v}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-zinc-900">Accept new bookings</p>
                  <p className="text-xs text-zinc-500">Paused listings stay hidden; existing stays are kept.</p>
                </div>
                <Switch
                  className="data-[state=checked]:bg-[#0f3d2e]"
                  checked={property.status === 'active'}
                  disabled={update.isPending}
                  onCheckedChange={(on) => save({ status: on ? 'active' : 'inactive' }, on ? `${property.name} is now live` : `${property.name} paused`)}
                />
              </div>

              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = Number(rate);
                  if (!rate || !Number.isFinite(value) || value <= 0) return toast.error('Enter a nightly rate above 0');
                  save({ nightlyRate: Math.round(value) }, `Nightly rate updated to ${money(Math.round(value), currency)}`);
                  setRate('');
                }}
              >
                <Label htmlFor="rate" className="text-sm font-medium">
                  Nightly rate
                </Label>
                <div className="flex gap-2">
                  <Input id="rate" type="number" min={1} inputMode="numeric" placeholder={String(property.nightlyRate)} value={rate} onChange={(e) => setRate(e.target.value)} className="h-9" />
                  <Button type="submit" size="sm" className="h-9 text-white" style={{ backgroundColor: BRAND }} disabled={update.isPending}>
                    {update.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update'}
                  </Button>
                </div>
                <p className="text-xs text-zinc-500">
                  Current rate {money(property.nightlyRate, currency)} · sleeps {property.maxGuests} · {property.beds} bedrooms · {property.baths} bathrooms
                </p>
              </form>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-medium text-zinc-900">Current & upcoming stays</p>
                  <Link to={`/supplier/bookings?q=${encodeURIComponent(property.name)}`} className="text-xs font-medium text-zinc-500 hover:text-zinc-900">
                    View in bookings
                  </Link>
                </div>
                {upcoming.length ? (
                  <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
                    {upcoming.map((b) => {
                      const startsIn = differenceInCalendarDays(new Date(b.checkIn), today);
                      return (
                        <li key={b.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-zinc-900">{b.guestName}</p>
                            <p className="text-xs tabular-nums text-zinc-500">
                              {format(new Date(b.checkIn), 'd MMM')} → {format(new Date(b.checkOut), 'd MMM')} · {b.reference}
                            </p>
                          </div>
                          <Badge tone={startsIn > 0 ? 'blue' : startsIn === 0 ? 'amber' : 'green'}>
                            {startsIn > 0 ? `In ${startsIn}d` : startsIn === 0 ? 'Today' : 'In house'}
                          </Badge>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="rounded-lg border border-dashed border-zinc-200 px-4 py-6 text-center text-xs text-zinc-500">No current or upcoming stays.</p>
                )}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

const emptyForm = { name: '', city: '', postcode: '', maxGuests: '2', beds: '1', baths: '1', nightlyRate: '' };

function AddPropertySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateProperties();
  const { data: existing } = useSupplierProperties();
  const [form, setForm] = useState(emptyForm);
  const [publish, setPublish] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof emptyForm, string>>>({});

  const field = (key: keyof typeof emptyForm, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={key} className="text-xs font-medium text-zinc-700">
        {label}
      </Label>
      <Input id={key} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={cn('h-9', errors[key] && 'border-red-400')} {...props} />
      {errors[key] && <p className="text-[11px] text-red-600">{errors[key]}</p>}
    </div>
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    (['name', 'city', 'postcode'] as const).forEach((k) => !form[k].trim() && (next[k] = 'Required'));
    const name = form.name.trim().toLowerCase();
    if (name && existing?.some((p) => p.name.toLowerCase() === name)) next.name = 'A listing with this name already exists';
    (['maxGuests', 'beds', 'baths', 'nightlyRate'] as const).forEach((k) => {
      const n = Number(form[k]);
      if (!form[k] || !Number.isFinite(n) || n <= 0) next[k] = 'Must be above 0';
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    const input: NewSupplierProperty = {
      name: form.name.trim(),
      city: form.city.trim(),
      postcode: form.postcode.trim().toUpperCase(),
      maxGuests: Number(form.maxGuests),
      beds: Number(form.beds),
      baths: Number(form.baths),
      nightlyRate: Math.round(Number(form.nightlyRate)),
      status: publish ? 'active' : 'inactive',
    };
    create.mutate([input], {
      onSuccess: () => {
        toast.success(`${input.name} added${publish ? ' and published' : ' as a draft'}`);
        setForm(emptyForm);
        setPublish(false);
        onClose();
      },
      onError: () => toast.error('Could not add property'),
    });
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto font-sans sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle className="font-sans">Add property</SheetTitle>
          <SheetDescription>Create a listing. You can add photos and amenities after it is saved.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {field('name', 'Property name', { placeholder: 'e.g. Riverside Loft' })}
          <div className="grid grid-cols-2 gap-3">
            {field('city', 'City', { placeholder: 'London' })}
            {field('postcode', 'Postcode', { placeholder: 'SE1 9PH' })}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {field('maxGuests', 'Max guests', { type: 'number', min: 1 })}
            {field('beds', 'Bedrooms', { type: 'number', min: 1 })}
            {field('baths', 'Bathrooms', { type: 'number', min: 1 })}
          </div>
          {field('nightlyRate', 'Nightly rate (GBP)', { type: 'number', min: 1, placeholder: '120' })}
          <div className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-zinc-900">Publish immediately</p>
              <p className="text-xs text-zinc-500">Otherwise it is saved as a paused draft.</p>
            </div>
            <Switch className="data-[state=checked]:bg-[#0f3d2e]" checked={publish} onCheckedChange={setPublish} />
          </div>
          <SheetFooter className="gap-2 pt-2 sm:justify-between">
            <Button type="button" variant="ghost" onClick={onClose}>
              <X className="mr-1.5 h-4 w-4" /> Cancel
            </Button>
            <Button type="submit" className="text-white" style={{ backgroundColor: BRAND }} disabled={create.isPending}>
              {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save property
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
