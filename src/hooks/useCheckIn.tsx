import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface CheckInResult {
  success: boolean;
  registration?: {
    id: string;
    attendee_name: string;
    attendee_email: string;
    ticket_code: string;
    event_title: string;
    checked_in: boolean;
    checked_in_at: string | null;
  };
  error?: string;
}

export function useCheckInByTicketCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ticketCode: string): Promise<CheckInResult> => {
      // First, find the registration by ticket code
      const { data: registration, error: findError } = await supabase
        .from('event_registrations')
        .select('*, events(title)')
        .eq('ticket_code', ticketCode)
        .maybeSingle();

      if (findError) throw findError;
      
      if (!registration) {
        return {
          success: false,
          error: 'Ticket not found. Please check the code and try again.',
        };
      }

      if (registration.checked_in) {
        return {
          success: false,
          error: `Already checked in at ${new Date(registration.checked_in_at!).toLocaleString()}`,
          registration: {
            id: registration.id,
            attendee_name: registration.attendee_name,
            attendee_email: registration.attendee_email,
            ticket_code: registration.ticket_code,
            event_title: (registration.events as any)?.title || 'Unknown Event',
            checked_in: true,
            checked_in_at: registration.checked_in_at,
          },
        };
      }

      // Check in the attendee
      const { error: updateError } = await supabase
        .from('event_registrations')
        .update({
          checked_in: true,
          checked_in_at: new Date().toISOString(),
        })
        .eq('id', registration.id);

      if (updateError) throw updateError;

      return {
        success: true,
        registration: {
          id: registration.id,
          attendee_name: registration.attendee_name,
          attendee_email: registration.attendee_email,
          ticket_code: registration.ticket_code,
          event_title: (registration.events as any)?.title || 'Unknown Event',
          checked_in: true,
          checked_in_at: new Date().toISOString(),
        },
      };
    },
    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ['admin', 'registrations'] });
        toast.success(`${result.registration?.attendee_name} checked in successfully!`);
      }
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useRecentCheckIns(limit: number = 10) {
  return useQuery({
    queryKey: ['admin', 'recent-check-ins', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_registrations')
        .select('id, attendee_name, attendee_email, ticket_code, checked_in_at, events(title)')
        .eq('checked_in', true)
        .not('checked_in_at', 'is', null)
        .order('checked_in_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data.map(r => ({
        ...r,
        event_title: (r.events as any)?.title || 'Unknown Event',
      }));
    },
    refetchInterval: 10000,
  });
}

export function useCheckInCountsByEvent() {
  return useQuery({
    queryKey: ['admin', 'check-in-counts-by-event'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_registrations')
        .select('event_id, checked_in, events(title, capacity)');

      if (error) throw error;

      const eventMap: Record<string, { title: string; capacity: number; checkedIn: number; total: number }> = {};
      for (const r of data) {
        const eid = r.event_id;
        if (!eventMap[eid]) {
          eventMap[eid] = {
            title: (r.events as any)?.title || 'Unknown',
            capacity: (r.events as any)?.capacity || 0,
            checkedIn: 0,
            total: 0,
          };
        }
        eventMap[eid].total++;
        if (r.checked_in) eventMap[eid].checkedIn++;
      }

      return Object.entries(eventMap).map(([id, v]) => ({ id, ...v }));
    },
    refetchInterval: 10000,
  });
}
