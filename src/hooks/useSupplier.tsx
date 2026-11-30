import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import property1 from '@/assets/supplier/property-1.jpg';
import property2 from '@/assets/supplier/property-2.jpg';
import property3 from '@/assets/supplier/property-3.jpg';
import property4 from '@/assets/supplier/property-4.jpg';
import property5 from '@/assets/supplier/property-5.jpg';
import property6 from '@/assets/supplier/property-6.jpg';
import property7 from '@/assets/supplier/property-7.jpg';
import { addDays, differenceInCalendarDays, format, isSameDay, startOfDay, subDays, subMonths } from 'date-fns';

/*
 * Supplier dashboard data layer.
 * All data currently comes from `mockSupplierApi`. To go live, implement the same
 * `SupplierApi` interface with Supabase queries (e.g. `supabase.from('bookings')...`)
 * and pass it to `supplierApi` below — the hooks and UI stay unchanged.
 */

export type PaymentStatus = 'paid' | 'pending' | 'partial' | 'refunded';
export type BookingStatus = 'confirmed' | 'pending' | 'cancelled';

export interface SupplierProfile {
  id: string;
  companyName: string;
  accountName: string;
  partnerId: string;
  isVerified: boolean;
  currency: string;
  contactName: string;
  contactEmail: string;
  payoutAccount: string;
  memberSince: string;
  responseRate: number;
}

export type PropertyStatus = 'active' | 'inactive';

export interface SupplierProperty {
  id: string;
  name: string;
  city: string;
  postcode: string;
  image: string;
  maxGuests: number;
  beds: number;
  baths: number;
  occupancy: number;
  rating: number;
  reviewCount: number;
  nightlyRate: number;
  status: PropertyStatus;
  /** Supplier-facing listing reference, e.g. REF-2187. */
  ref: string;
  /** Lifetime completed stays at this listing. */
  completedBookings: number;
}

export interface SupplierReview {
  id: string;
  guestName: string;
  propertyName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SupplierBooking {
  id: string;
  reference: string;
  guestName: string;
  guestEmail: string;
  propertyName: string;
  propertyCity: string;
  propertyPostcode: string;
  checkIn: string;
  checkOut: string;
  bookedAt: string;
  guests: number;
  extensionNights: number;
  extensionPayout: number;
  payout: number;
  /** Amount of `payout + extensionPayout` already settled to the supplier. */
  paidAmount: number;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  /** Corporate client the stay is billed to, or null for leisure guests. */
  company: string | null;
  accessCode: string;
  extensionStatus: 'approved' | 'pending' | null;
}

export interface SupplierCancellation {
  id: string;
  reference: string;
  guestName: string;
  company: string | null;
  propertyName: string;
  propertyRef: string;
  checkIn: string;
  checkOut: string;
  value: number;
  refund: number;
  cancelledAt: string;
  bookedAt: string;
  reason: string;
}

export interface SupplierStats {
  totalProperties: number;
  newPropertiesThisMonth: number;
  upcomingBookings14d: number;
  upcomingDelta: number;
  totalBookings: number;
  totalBookingsDelta: number;
  occupancyRate: number;
  occupancyDelta: number;
  avgStayNights: number;
  avgStayDelta: number;
  ratingBreakdown: number[];
}

export interface SupplierTrendPoint {
  month: string;
  bookings: number;
  payout: number;
  occupancy: number;
}

export type TrendPeriod = '3m' | '6m' | '12m';

export interface SupplierApi {
  getProfile(): Promise<SupplierProfile>;
  getStats(): Promise<SupplierStats>;
  getProperties(): Promise<SupplierProperty[]>;
  getBookings(): Promise<SupplierBooking[]>;
  getTrend(period: TrendPeriod): Promise<SupplierTrendPoint[]>;
  getReviews(): Promise<SupplierReview[]>;
  getCancellations(): Promise<SupplierCancellation[]>;
  decideExtension(bookingId: string, decision: 'approved' | 'declined'): Promise<SupplierBooking>;
  createProperties(input: NewSupplierProperty[]): Promise<SupplierProperty[]>;
  updateProperty(id: string, patch: SupplierPropertyPatch): Promise<SupplierProperty>;
}

export type NewSupplierProperty = Pick<SupplierProperty, 'name' | 'city' | 'postcode' | 'maxGuests' | 'beds' | 'baths' | 'nightlyRate'> & {
  status?: PropertyStatus;
};

export type SupplierPropertyPatch = Partial<Pick<SupplierProperty, 'status' | 'nightlyRate' | 'maxGuests'>>;

const delay = <T,>(value: T, ms = 600) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

const GUESTS = [
  'Olivia Bennett', 'James Carter', 'Amelia Hughes', 'Noah Patel', 'Isla Morgan',
  'Arjun Mehta', 'Sophie Turner', 'Liam O\'Connor', 'Priya Sharma', 'Ethan Brooks',
  'Grace Walker', 'Mia Thompson',
];
const PROPERTIES: SupplierProperty[] = [
  { id: 'p-1', ref: 'REF-2185', completedBookings: 28, rating: 4.9, reviewCount: 128, nightlyRate: 145, occupancy: 96, name: 'Riverside Loft', city: 'London', postcode: 'SE1 9PH', image: property1, maxGuests: 4, beds: 2, baths: 1, status: 'active' },
  { id: 'p-2', ref: 'REF-2187', completedBookings: 22, rating: 4.8, reviewCount: 96, nightlyRate: 165, occupancy: 91, name: 'Canary View Suites', city: 'London', postcode: 'E14 5AB', image: property2, maxGuests: 4, beds: 3, baths: 2, status: 'active' },
  { id: 'p-3', ref: 'REF-2188', completedBookings: 19, rating: 4.7, reviewCount: 74, nightlyRate: 185, occupancy: 88, name: 'Old Town Apartment', city: 'Edinburgh', postcode: 'EH1 1RE', image: property3, maxGuests: 6, beds: 3, baths: 2, status: 'active' },
  { id: 'p-4', ref: 'REF-2195', completedBookings: 6, rating: 4.5, reviewCount: 22, nightlyRate: 95, occupancy: 0, name: 'Harbourside Studio', city: 'Bristol', postcode: 'BS1 5TX', image: property4, maxGuests: 2, beds: 1, baths: 1, status: 'inactive' },
  { id: 'p-5', ref: 'REF-2201', completedBookings: 18, rating: 4.6, reviewCount: 58, nightlyRate: 120, occupancy: 84, name: 'Northern Quarter Flat', city: 'Manchester', postcode: 'M4 1HN', image: property5, maxGuests: 4, beds: 2, baths: 2, status: 'active' },
  { id: 'p-6', ref: 'REF-2214', completedBookings: 14, rating: 4.9, reviewCount: 41, nightlyRate: 210, occupancy: 93, name: 'Castle Mews House', city: 'York', postcode: 'YO1 9RN', image: property6, maxGuests: 6, beds: 3, baths: 2, status: 'active' },
  { id: 'p-7', ref: 'REF-2433', completedBookings: 3, rating: 4.4, reviewCount: 12, nightlyRate: 110, occupancy: 0, name: 'Baltic Triangle Loft', city: 'Liverpool', postcode: 'L1 0AH', image: property7, maxGuests: 3, beds: 2, baths: 1, status: 'inactive' },
];
// Bookings and reviews reference the seeded listings only, so adding properties never reshuffles them.
const SEED_PROPERTIES = PROPERTIES.map((p) => ({ ...p }));
const COMPANIES = ['Deloitte UK', null, 'McKinsey & Co', 'Amazon AWS', null, 'Barclays Global', 'Goldman Sachs', null, 'Siemens Energy', 'Lux Consult'];
const PAYMENTS: PaymentStatus[] = ['paid', 'paid', 'pending', 'partial', 'paid', 'refunded'];

// [checkIn offset, originally booked nights, extension nights] relative to today
const BOOKING_PLAN: [number, number, number][] = [
  [-4, 6, 0], [-2, 9, 2], [-10, 12, 3], [0, 3, 0], [0, 5, 0], [-3, 3, 0],
  [-6, 6, 0], [2, 4, 0], [5, 7, 0], [9, 3, 0], [12, 10, 0], [20, 5, 0],
  [-1, 14, 4], [26, 2, 0],
];

function buildMockBookings(): SupplierBooking[] {
  const today = startOfDay(new Date());
  return BOOKING_PLAN.map(([offset, nights, ext], i) => {
    const property = SEED_PROPERTIES[i % SEED_PROPERTIES.length];
    const guestName = GUESTS[i % GUESTS.length];
    const checkIn = addDays(today, offset);
    const checkOut = addDays(checkIn, nights + ext);
    const nightly = 85 + ((i * 37) % 90);
    const paymentStatus = PAYMENTS[i % PAYMENTS.length];
    const gross = (nights + ext) * nightly;
    return {
      id: `bk-${i + 1}`,
      reference: `GR-${(24810 + i * 7).toString()}`,
      guestName,
      guestEmail: `${guestName.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      propertyName: property.name,
      propertyCity: property.city,
      propertyPostcode: property.postcode,
      checkIn: checkIn.toISOString(),
      checkOut: checkOut.toISOString(),
      bookedAt: new Date(Math.min(subDays(checkIn, 3 + ((i * 11) % 28)).getTime(), Date.now() - (i + 1) * 3_600_000 * 7)).toISOString(),
      guests: 1 + (i % 4),
      extensionNights: ext,
      extensionPayout: ext * nightly,
      payout: nights * nightly,
      paidAmount: paymentStatus === 'paid' ? gross : paymentStatus === 'partial' ? Math.round(gross * 0.4) : 0,
      paymentStatus,
      status: offset > 15 && i % 2 === 0 ? 'pending' : 'confirmed',
      company: COMPANIES[i % COMPANIES.length],
      accessCode: `${4 + (i % 5)}KEY-${(7710 - i * 413).toString().padStart(4, '0')}`,
      extensionStatus: ext ? (i === 1 ? 'pending' : 'approved') : null,
    };
  });
}

// [checkIn offset, nights, days before check-in it was cancelled, refund share]
const CANCELLATION_PLAN: [number, number, number, number, string][] = [
  [3, 4, 3, 1, 'Corporate travel rescheduled'],
  [-3, 3, 0, 0.5, 'Flight disruption'],
  [11, 6, 9, 1, 'Project postponed'],
  [-12, 2, 1, 0, 'No-show'],
];

function buildMockCancellations(): SupplierCancellation[] {
  const today = startOfDay(new Date());
  return CANCELLATION_PLAN.map(([offset, nights, notice, share, reason], i) => {
    const property = SEED_PROPERTIES[(i * 3 + 1) % SEED_PROPERTIES.length];
    const checkIn = addDays(today, offset);
    const value = nights * (property.nightlyRate + 100);
    const guestName = ['Marcus Vance', 'Elena Rostova', 'Daniel Okafor', 'Hannah Price'][i];
    return {
      id: `cx-${i + 1}`,
      reference: `GR-${24700 + i * 13}`,
      guestName,
      company: ['BP International', 'Siemens Energy', null, 'KPMG'][i],
      propertyName: property.name,
      propertyRef: property.ref,
      checkIn: checkIn.toISOString(),
      checkOut: addDays(checkIn, nights).toISOString(),
      value,
      refund: Math.round(value * share),
      cancelledAt: subDays(checkIn, notice).toISOString(),
      bookedAt: subDays(checkIn, notice + 9 + i * 4).toISOString(),
      reason,
    };
  });
}

function buildMockTrend(period: TrendPeriod): SupplierTrendPoint[] {
  const months = period === '3m' ? 3 : period === '6m' ? 6 : 12;
  const now = new Date();
  return Array.from({ length: months }, (_, i) => {
    const date = subMonths(now, months - 1 - i);
    const seed = date.getFullYear() * 12 + date.getMonth();
    const bookings = 14 + Math.round(6 * Math.sin(seed / 1.7));
    return { month: format(date, 'MMM'), bookings, payout: bookings * (420 + ((seed * 53) % 160)), occupancy: 74 + ((seed * 7) % 19) };
  });
}

const REVIEW_COMMENTS: [number, string][] = [
  [5, 'Spotless flat, great location and the check-in instructions were crystal clear.'],
  [5, 'Felt like home. Fast Wi-Fi and a really comfortable bed — would book again.'],
  [4, 'Lovely space and quick replies from the host. Street noise at night was a little loud.'],
  [5, 'Perfect for our work trip. Kitchen had everything we needed.'],
  [4, 'Great value for the area. Towels could be refreshed more often on long stays.'],
  [5, 'Beautiful views and a seamless extension when our plans changed.'],
];

function buildMockReviews(): SupplierReview[] {
  return REVIEW_COMMENTS.map(([rating, comment], i) => ({
    id: `rv-${i + 1}`,
    guestName: GUESTS[(i * 5 + 2) % GUESTS.length],
    propertyName: SEED_PROPERTIES[(i * 2) % SEED_PROPERTIES.length].name,
    rating,
    comment,
    createdAt: subDays(new Date(), 1 + i * 3).toISOString(),
  }));
}

let BOOKINGS: SupplierBooking[] | null = null;
const bookingsStore = () => (BOOKINGS ??= buildMockBookings());

export const mockSupplierApi: SupplierApi = {
  getProfile: () =>
    delay({
      id: 'sup-1705',
      companyName: 'Test Company',
      accountName: 'Grhum Limited',
      partnerId: '1705',
      isVerified: true,
      currency: 'GBP',
      contactName: 'Grace Lawson',
      contactEmail: 'partners@testcompany.co.uk',
      payoutAccount: 'Barclays •••• 4821',
      memberSince: '2023-03-14',
      responseRate: 98,
    }, 200),
  getStats: () => {
    const bookings = buildMockBookings();
    const today = startOfDay(new Date());
    const upcoming = bookings.filter((b) => {
      const d = differenceInCalendarDays(new Date(b.checkIn), today);
      return d > 0 && d <= 14;
    }).length;
    return delay({
      totalProperties: PROPERTIES.length,
      newPropertiesThisMonth: 2,
      upcomingBookings14d: upcoming,
      upcomingDelta: 18,
      totalBookings: 128 + bookings.length,
      totalBookingsDelta: 12,
      occupancyRate: 92,
      occupancyDelta: 10,
      avgStayNights:
        Math.round((bookings.reduce((sum, b) => sum + nightsBetween(b.checkIn, b.checkOut), 0) / bookings.length) * 10) / 10,
      avgStayDelta: 8,
      ratingBreakdown: [78, 16, 4, 1, 1],
    });
  },
  getProperties: () => delay(PROPERTIES.map((p) => ({ ...p })), 500),
  getBookings: () => delay(bookingsStore().map((b) => ({ ...b })), 900),
  getTrend: (period) => delay(buildMockTrend(period), 700),
  getReviews: () => delay(buildMockReviews(), 650),
  getCancellations: () => delay(buildMockCancellations(), 750),
  decideExtension: (bookingId, decision) => {
    const b = bookingsStore().find((x) => x.id === bookingId);
    if (!b) return Promise.reject(new Error('Booking not found'));
    if (decision === 'approved') {
      b.extensionStatus = 'approved';
    } else {
      b.checkOut = subDays(new Date(b.checkOut), b.extensionNights).toISOString();
      // Money already settled stays recorded; a stay now fully covered counts as paid.
      if ((b.paymentStatus === 'pending' || b.paymentStatus === 'partial') && b.paidAmount >= b.payout) b.paymentStatus = 'paid';
      b.extensionNights = 0;
      b.extensionPayout = 0;
      b.extensionStatus = null;
    }
    return delay({ ...b }, 400);
  },
  createProperties: (input) => {
    const images = [property1, property2, property3, property4, property5, property6, property7];
    const created = input.map((p, i) => ({
      ...p,
      id: `p-${Date.now()}-${i}`,
      image: images[(PROPERTIES.length + i) % images.length],
      occupancy: 0,
      rating: 0,
      reviewCount: 0,
      ref: `REF-${2440 + PROPERTIES.length + i}`,
      completedBookings: 0,
      status: p.status ?? 'inactive',
    }));
    PROPERTIES.push(...created);
    return delay(created, 700);
  },
  updateProperty: (id, patch) => {
    const property = PROPERTIES.find((p) => p.id === id);
    if (!property) return Promise.reject(new Error('Property not found'));
    Object.assign(property, patch);
    return delay({ ...property }, 400);
  },
};

const supplierApi: SupplierApi = mockSupplierApi;

export function useSupplierProfile() {
  return useQuery({ queryKey: ['supplier', 'profile'], queryFn: () => supplierApi.getProfile() });
}

export function useSupplierStats() {
  return useQuery({ queryKey: ['supplier', 'stats'], queryFn: () => supplierApi.getStats() });
}

export function useSupplierProperties() {
  return useQuery({ queryKey: ['supplier', 'properties'], queryFn: () => supplierApi.getProperties() });
}

export function useSupplierBookings() {
  return useQuery({
    queryKey: ['supplier', 'bookings'],
    queryFn: () => supplierApi.getBookings(),
    refetchInterval: 30000,
  });
}

export function useSupplierTrend(period: TrendPeriod) {
  return useQuery({ queryKey: ['supplier', 'trend', period], queryFn: () => supplierApi.getTrend(period) });
}

export function useSupplierReviews() {
  return useQuery({ queryKey: ['supplier', 'reviews'], queryFn: () => supplierApi.getReviews() });
}

export function useSupplierCancellations() {
  return useQuery({ queryKey: ['supplier', 'cancellations'], queryFn: () => supplierApi.getCancellations() });
}

export function useCreateProperties() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewSupplierProperty[]) => supplierApi.createProperties(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplier'] }),
  });
}

export function useDecideExtension() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'approved' | 'declined' }) => supplierApi.decideExtension(id, decision),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplier'] }),
  });
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: SupplierPropertyPatch }) => supplierApi.updateProperty(id, patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplier'] }),
  });
}

/* ---------- Derived booking tracker helpers ---------- */

export type TrackerKey = 'all' | 'inHouse' | 'arriving' | 'leaving' | 'ending7' | 'upcoming' | 'extended';

export const TRACKER_FILTERS: Record<TrackerKey, (b: SupplierBooking, today: Date) => boolean> = {
  all: () => true,
  inHouse: (b, t) => new Date(b.checkIn) <= t && new Date(b.checkOut) > t,
  arriving: (b, t) => isSameDay(new Date(b.checkIn), t),
  leaving: (b, t) => isSameDay(new Date(b.checkOut), t),
  ending7: (b, t) => {
    const left = differenceInCalendarDays(new Date(b.checkOut), t);
    return new Date(b.checkIn) <= t && left > 0 && left <= 7;
  },
  upcoming: (b, t) => new Date(b.checkIn) > t,
  extended: (b) => b.extensionNights > 0,
};

export function nightsBetween(checkIn: string, checkOut: string) {
  return differenceInCalendarDays(new Date(checkOut), new Date(checkIn));
}

export function useBookingTracker(bookings: SupplierBooking[] | undefined) {
  const today = startOfDay(new Date());
  const list = (bookings ?? []).filter((b) => b.status !== 'cancelled');
  const groups = Object.fromEntries(
    (Object.keys(TRACKER_FILTERS) as TrackerKey[]).map((key) => [
      key,
      list.filter((b) => TRACKER_FILTERS[key](b, today)),
    ]),
  ) as Record<TrackerKey, SupplierBooking[]>;
  return { today, groups };
}

export function formatMoney(value: number, currency = 'GBP') {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
}
