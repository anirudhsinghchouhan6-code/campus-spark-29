import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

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
}

export interface RegistrationAnswer {
  id: string;
  registration_id: string;
  question_id: string;
  answer: string | null;
  created_at: string;
}

export function useRegistrationQuestions(eventId?: string) {
  return useQuery({
    queryKey: ['registration-questions', eventId],
    queryFn: async () => {
      // Get global questions (event_id is null) and event-specific questions
      let query = supabase
        .from('registration_questions')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (eventId) {
        query = query.or(`event_id.is.null,event_id.eq.${eventId}`);
      } else {
        query = query.is('event_id', null);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      return data.map(q => ({
        ...q,
        options: Array.isArray(q.options) ? q.options : [],
      })) as RegistrationQuestion[];
    },
    enabled: true,
  });
}

export function useAllRegistrationQuestions() {
  return useQuery({
    queryKey: ['admin', 'registration-questions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('registration_questions')
        .select('*, events(title)')
        .order('display_order', { ascending: true });

      if (error) throw error;
      return data.map(q => ({
        ...q,
        options: Array.isArray(q.options) ? q.options : [],
      }));
    },
  });
}

export function useCreateQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (questionData: Partial<RegistrationQuestion>) => {
      const { data, error } = await supabase
        .from('registration_questions')
        .insert({
          ...questionData,
          options: questionData.options || [],
        } as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registration-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'registration-questions'] });
      toast.success('Question created successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useUpdateQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...questionData }: Partial<RegistrationQuestion> & { id: string }) => {
      const { data, error } = await supabase
        .from('registration_questions')
        .update({
          ...questionData,
          options: questionData.options || [],
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registration-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'registration-questions'] });
      toast.success('Question updated successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('registration_questions')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registration-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'registration-questions'] });
      toast.success('Question deleted successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useSaveAnswers() {
  return useMutation({
    mutationFn: async ({
      registrationId,
      answers,
    }: {
      registrationId: string;
      answers: { question_id: string; answer: string }[];
    }) => {
      const insertData = answers.map(a => ({
        registration_id: registrationId,
        question_id: a.question_id,
        answer: a.answer,
      }));

      const { error } = await supabase
        .from('registration_answers')
        .insert(insertData);

      if (error) throw error;
    },
    onError: (error: Error) => {
      console.error('Failed to save answers:', error);
    },
  });
}
