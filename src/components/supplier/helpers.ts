import { differenceInCalendarDays, format } from 'date-fns';
import { nightsBetween, type PaymentStatus, type SupplierBooking, type TrackerKey, type TrendPeriod } from '@/hooks/useSupplier';

/* Shared constants and helpers for the supplier portal pages. */

export const BRAND = '#0f3d2e';
export const card = 'rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04)]';

export const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
});

export function greeting(date: Date) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const statusTone = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15 [--dot:theme(colors.emerald.500)]',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/15 [--dot:theme(colors.amber.500)]',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/15 [--dot:theme(colors.blue.500)]',
  red: 'bg-red-50 text-red-700 ring-red-600/15 [--dot:theme(colors.red.500)]',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15 [--dot:theme(colors.violet.500)]',
  zinc: 'bg-zinc-100 text-zinc-600 ring-zinc-500/15 [--dot:theme(colors.zinc.400)]',
};

export const paymentTone: Record<PaymentStatus, keyof typeof statusTone> = {
  paid: 'green',
  pending: 'amber',
  partial: 'blue',
  refunded: 'red',
};

export const periodLabels: Record<TrendPeriod, string> = { '3m': 'Last 3 months', '6m': 'Last 6 months', '12m': 'Last 12 months' };

export const matrixTiles: { key: TrackerKey; label: string; color: string }[] = [
  { key: 'all', label: 'All bookings', color: '#18181b' },
  { key: 'inHouse', label: 'In house now', color: '#059669' },
  { key: 'arriving', label: 'Arriving today', color: '#ea580c' },
  { key: 'leaving', label: 'Leaving today', color: '#7c3aed' },
  { key: 'ending7', label: 'Ending ≤ 7 days', color: '#0d9488' },
  { key: 'upcoming', label: 'Upcoming', color: '#2563eb' },
  { key: 'extended', label: 'Extensions', color: '#16a34a' },
];

export function matchesQuery(b: SupplierBooking, query: string) {
  const q = query.trim().toLowerCase();
  return !q || [b.reference, b.guestName, b.propertyName, b.propertyCity, b.propertyPostcode].some((v) => v.toLowerCase().includes(q));
}

export function stayStatus(b: SupplierBooking, today: Date) {
  const nights = nightsBetween(b.checkIn, b.checkOut);
  const elapsed = Math.min(Math.max(differenceInCalendarDays(today, new Date(b.checkIn)), 0), nights);
  const startsIn = differenceInCalendarDays(new Date(b.checkIn), today);
  if (startsIn > 0) return { label: `Starts in ${startsIn}d`, tone: 'blue' as const, nights, elapsed, bar: 'bg-blue-500' };
  if (elapsed >= nights) return { label: 'Checked out', tone: 'zinc' as const, nights, elapsed, bar: 'bg-zinc-400' };
  if (startsIn === 0) return { label: 'Arriving today', tone: 'amber' as const, nights, elapsed, bar: 'bg-amber-500' };
  return { label: 'In house', tone: 'green' as const, nights, elapsed, bar: 'bg-emerald-600' };
}

export const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function downloadBookingsCsv(rows: SupplierBooking[], filename: string) {
  const header = ['Reference', 'Guest', 'Email', 'Property', 'City', 'Postcode', 'Check-in', 'Check-out', 'Guests', 'Extension nights', 'Payout', 'Paid', 'Settlement', 'Status'];
  const lines = rows.map((b) => [
    b.reference, b.guestName, b.guestEmail, b.propertyName, b.propertyCity, b.propertyPostcode,
    format(new Date(b.checkIn), 'yyyy-MM-dd'), format(new Date(b.checkOut), 'yyyy-MM-dd'), b.guests, b.extensionNights,
    (b.payout + b.extensionPayout).toFixed(2), b.paidAmount.toFixed(2), b.paymentStatus, b.status,
  ]);
  const csv = [header, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

export function downloadFile(content: string, filename: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
