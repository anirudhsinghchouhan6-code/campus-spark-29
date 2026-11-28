import { format } from 'date-fns';
import { ArrowDownRight, ArrowUpRight, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { formatMoney, type SupplierBooking } from '@/hooks/useSupplier';
import { cn } from '@/lib/utils';
import { BRAND, paymentTone, statusTone, stayStatus } from './helpers';

/* Shared UI building blocks for the supplier portal pages. */

export function Badge({ tone, children, dot = true, className }: { tone: keyof typeof statusTone; children: React.ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset', statusTone[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-[var(--dot)]" />}
      {children}
    </span>
  );
}

export function Delta({ value, suffix = '%' }: { value: number; suffix?: string }) {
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

export function LiveDot() {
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

export function CardHeader({ title, description, action, badge }: { title: string; description?: string; action?: React.ReactNode; badge?: React.ReactNode }) {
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

export function BookingSheet({ booking, currency, today, onClose }: { booking: SupplierBooking | null; currency: string; today: Date; onClose: () => void }) {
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
