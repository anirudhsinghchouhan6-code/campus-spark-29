import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Bookmark } from '@/lib/types';
import { toast } from 'sonner';
import { useAuth } from './useAuth';

export function useBookmarks() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['bookmarks', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('bookmarks')
        .select(`
          *,
          events (*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Bookmark[];
    },
    enabled: !!user,
  });
}

export function useIsBookmarked(eventId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['bookmarks', user?.id, eventId],
    queryFn: async () => {
      if (!user) return false;

      const { data, error } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', user.id)
        .eq('event_id', eventId)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    },
    enabled: !!user && !!eventId,
  });
}

export function useToggleBookmark() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ eventId, isBookmarked }: { eventId: string; isBookmarked: boolean }) => {
      if (!user) throw new Error('You must be logged in to bookmark events');

      if (isBookmarked) {
        const { error } = await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', user.id)
          .eq('event_id', eventId);

        if (error) throw error;
        return { action: 'removed' };
      } else {
        const { error } = await supabase
          .from('bookmarks')
          .insert({ user_id: user.id, event_id: eventId });

        if (error) throw error;
        return { action: 'added' };
      }
    },
    onSuccess: (result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
      toast.success(result.action === 'added' ? 'Event bookmarked!' : 'Bookmark removed');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
