export type EventCategory = 'Cultural' | 'Technical' | 'Sports' | 'Academic' | 'Workshop' | 'Seminar';
export type RegistrationStatus = 'confirmed' | 'cancelled' | 'pending';
export type AppRole = 'admin' | 'moderator' | 'user';

export interface Event {
  id: string;
  title: string;
  description: string | null;
  short_description: string | null;
  category: EventCategory;
  image_url: string | null;
  start_date: string;
  end_date: string;
  location: string;
  venue_address: string | null;
  latitude: number | null;
  longitude: number | null;
  price: number;
  capacity: number;
  is_featured: boolean;
  is_published: boolean;
  organizer: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventWithRegistrations extends Event {
  registration_count?: number;
}

export interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
  enrollment_number: string | null;
  created_at: string;
  updated_at: string;
}

export interface Registration {
  id: string;
  event_id: string;
  user_id: string;
  attendee_name: string;
  attendee_email: string;
  enrollment_number: string | null;
  ticket_code: string;
  status: RegistrationStatus;
  amount_paid: number;
  checked_in: boolean;
  checked_in_at: string | null;
  created_at: string;
  updated_at: string;
  events?: Event;
}

export interface Bookmark {
  id: string;
  user_id: string;
  event_id: string;
  created_at: string;
  events?: Event;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  max_discount: number | null;
  min_order_amount: number | null;
  event_id: string | null;
  usage_limit: number | null;
  used_count: number;
  is_active: boolean;
  valid_from: string;
  valid_until: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RegistrationQuestion {
  id: string;
  event_id: string | null;
  question: string;
  question_type: 'text' | 'textarea' | 'select' | 'checkbox' | 'radio';
  options: string[];
  is_required: boolean;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RegistrationAnswer {
  id: string;
  registration_id: string;
  question_id: string;
  answer: string | null;
  created_at: string;
}
