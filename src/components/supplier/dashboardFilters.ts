import { createContext, useContext, useMemo } from 'react';
import { endOfDay, endOfMonth, format, startOfDay, startOfMonth, startOfYear, subMonths } from 'date-fns';
import { useSupplierBookings, useSupplierCancellations, useSupplierProperties, type SupplierBooking, type SupplierCancellation } from '@/hooks/useSupplier';

/* Dashboard-wide filters (period, property, location, client) shared by the booking sections. */

export type PeriodPreset = 'thisMonth' | 'lastMonth' | '3m' | '6m' | 'ytd' | '12m' | 'custom';
export type DateField = 'bookedAt' | 'checkIn' | 'checkOut';
export const LEISURE = '__leisure';

export interface DashboardFilters {
  preset: PeriodPreset;
  from: string;
  to: string;
  property: string;
  city: string;
  client: string;
  dateField: DateField;
}

export const presetLabels: Record<PeriodPreset, string> = {
  thisMonth: 'This month',
  lastMonth: 'Last month',
  '3m': '3 months',
  '6m': '6 months',
  ytd: 'Year to date',
  '12m': '12 months',
  custom: 'Custom',
};

export const dateFieldLabels: Record<DateField, string> = { bookedAt: 'Booking date', checkIn: 'Check-in date', checkOut: 'Check-out date' };

const iso = (d: Date) => format(d, 'yyyy-MM-dd');

export function presetRange(preset: Exclude<PeriodPreset, 'custom'>, now = new Date()) {
  switch (preset) {
    case 'thisMonth':
      return { from: iso(startOfMonth(now)), to: iso(endOfMonth(now)) };
    case 'lastMonth':
      return { from: iso(startOfMonth(subMonths(now, 1))), to: iso(endOfMonth(subMonths(now, 1))) };
    case 'ytd':
      return { from: iso(startOfYear(now)), to: iso(now) };
    default: {
      const months = preset === '3m' ? 3 : preset === '6m' ? 6 : 12;
      return { from: iso(startOfMonth(subMonths(now, months - 1))), to: iso(endOfMonth(now)) };
    }
  }
}

export const defaultFilters = (): DashboardFilters => ({ preset: '12m', ...presetRange('12m'), property: 'all', city: 'all', client: 'all', dateField: 'bookedAt' });

export const FiltersContext = createContext<{ filters: DashboardFilters; setFilters: (f: DashboardFilters) => void } | null>(null);

export function useDashboardFilters() {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useDashboardFilters must be used inside DashboardFiltersProvider');
  return ctx;
}

function inRange(date: string, f: DashboardFilters) {
  const d = new Date(date);
  return d >= startOfDay(new Date(`${f.from}T00:00:00`)) && d <= endOfDay(new Date(`${f.to}T00:00:00`));
}

function matchesClient(company: string | null, client: string) {
  return client === 'all' || (client === LEISURE ? !company : company === client);
}

export function filterBookings(list: SupplierBooking[] | undefined, f: DashboardFilters) {
  return (list ?? []).filter(
    (b) =>
      (f.property === 'all' || b.propertyName === f.property) &&
      (f.city === 'all' || b.propertyCity === f.city) &&
      matchesClient(b.company, f.client) &&
      inRange(b[f.dateField], f),
  );
}

export function filterCancellations(list: SupplierCancellation[] | undefined, f: DashboardFilters, cityOf: (property: string) => string | undefined) {
  return (list ?? []).filter(
    (c) =>
      (f.property === 'all' || c.propertyName === f.property) &&
      (f.city === 'all' || cityOf(c.propertyName) === f.city) &&
      matchesClient(c.company, f.client) &&
      inRange(f.dateField === 'bookedAt' ? c.cancelledAt : c[f.dateField], f),
  );
}

/** Bookings and cancellations narrowed by the dashboard filter bar. */
export function useFilteredData() {
  const { filters } = useDashboardFilters();
  const bookings = useSupplierBookings();
  const cancellations = useSupplierCancellations();
  const { data: properties } = useSupplierProperties();
  return useMemo(() => {
    const cityOf = (name: string) => properties?.find((p) => p.name === name)?.city;
    return {
      isLoading: bookings.isLoading || cancellations.isLoading,
      bookings: filterBookings(bookings.data, filters),
      cancellations: filterCancellations(cancellations.data, filters, cityOf),
    };
  }, [bookings.data, bookings.isLoading, cancellations.data, cancellations.isLoading, filters, properties]);
}

export function useFilteredBookings() {
  const { bookings, isLoading } = useFilteredData();
  return { data: bookings, isLoading };
}

