import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Event, EventCategory, EventWithRegistrations } from '@/lib/types';
import { toast } from 'sonner';

interface EventFilters {
  category?: EventCategory | 'all';
  search?: string;
  startDate?: Date;
  endDate?: Date;
  priceRange?: 'free' | 'paid' | 'all';
}

export function useEvents(filters?: EventFilters) {
  return useQuery({
    queryKey: ['events', filters],
    queryFn: async () => {
      let query = supabase
        .from('events')
        .select('*')
        .eq('is_published', true)
        .order('start_date', { ascending: true });

      if (filters?.category && filters.category !== 'all') {
        query = query.eq('category', filters.category);
      }

      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,location.ilike.%${filters.search}%`);
      }

      if (filters?.startDate) {
        query = query.gte('start_date', filters.startDate.toISOString());
      }

      if (filters?.endDate) {
        query = query.lte('end_date', filters.endDate.toISOString());
      }

      if (filters?.priceRange === 'free') {
        query = query.eq('price', 0);
      } else if (filters?.priceRange === 'paid') {
        query = query.gt('price', 0);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as Event[];
    },
  });
}

export function useFeaturedEvents() {
  return useQuery({
    queryKey: ['events', 'featured'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('is_published', true)
        .eq('is_featured', true)
        .gte('end_date', new Date().toISOString())
        .order('start_date', { ascending: true })
        .limit(5);

      if (error) throw error;
      return data as Event[];
    },
  });
}

export function useUpcomingEvents(limit = 6) {
  return useQuery({
    queryKey: ['events', 'upcoming', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('is_published', true)
        .gte('end_date', new Date().toISOString())
        .order('start_date', { ascending: true })
        .limit(limit);

      if (error) throw error;
      return data as Event[];
    },
  });
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: ['events', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Event not found');
      return data as Event;
    },
    enabled: !!id,
  });
}

export function useEventRegistrationCount(eventId: string) {
  return useQuery({
    queryKey: ['events', eventId, 'registration_count'],
    queryFn: async () => {
      const [countRes, eventRes] = await Promise.all([
        supabase.rpc('get_event_registration_count', { event_uuid: eventId }),
        supabase.from('events').select('registered_count_override').eq('id', eventId).maybeSingle(),
      ]);

      if (countRes.error) throw countRes.error;
      const realCount = (countRes.data as number) || 0;
      const override = (eventRes.data as { registered_count_override: number | null } | null)?.registered_count_override;
      return override != null ? Math.max(override, realCount) : realCount;
    },
    enabled: !!eventId,
  });
}

export function useRegisterForEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      eventId,
      attendeeName,
      attendeeEmail,
      enrollmentNumber,
    }: {
      eventId: string;
      attendeeName: string;
      attendeeEmail: string;
      enrollmentNumber?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('You must be logged in to register');

      const { data: event } = await supabase
        .from('events')
        .select('price')
        .eq('id', eventId)
        .single();

      const ticketCode = `ITM-${Date.now().toString(36).toUpperCase()}`;

      const { data, error } = await supabase
        .from('event_registrations')
        .insert({
          event_id: eventId,
          user_id: user.id,
          attendee_name: attendeeName,
          attendee_email: attendeeEmail,
          enrollment_number: enrollmentNumber || null,
          amount_paid: event?.price || 0,
          ticket_code: ticketCode,
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new Error('You have already registered for this event');
        }
        throw error;
      }
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['events', variables.eventId, 'registration_count'] });
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
      toast.success('Successfully registered for the event!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
