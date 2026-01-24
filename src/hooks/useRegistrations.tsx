import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Registration } from '@/lib/types';
import { useAuth } from './useAuth';

export function useRegistrations() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['registrations', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('event_registrations')
        .select(`
          *,
          events (*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Registration[];
    },
    enabled: !!user,
  });
}

export function useRegistration(id: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['registrations', user?.id, id],
    queryFn: async () => {
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('event_registrations')
        .select(`
          *,
          events (*)
        `)
        .eq('id', id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Registration not found');
      return data as Registration;
    },
    enabled: !!user && !!id,
  });
}

export function useUserEventRegistration(eventId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['registrations', user?.id, 'event', eventId],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from('event_registrations')
        .select('*')
        .eq('user_id', user.id)
        .eq('event_id', eventId)
        .maybeSingle();

      if (error) throw error;
      return data as Registration | null;
    },
    enabled: !!user && !!eventId,
  });
}
