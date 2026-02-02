import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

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
  created_at: string;
}

export function useCoupons() {
  return useQuery({
    queryKey: ['coupons'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Coupon[];
    },
  });
}

export function useValidateCoupon() {
  return useMutation({
    mutationFn: async ({ 
      code, 
      eventId, 
      amount 
    }: { 
      code: string; 
      eventId: string; 
      amount: number;
    }) => {
      const { data: coupon, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', code.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      if (!coupon) throw new Error('Invalid coupon code');

      // Check if coupon is valid for this event
      if (coupon.event_id && coupon.event_id !== eventId) {
        throw new Error('This coupon is not valid for this event');
      }

      // Check validity dates
      const now = new Date();
      if (new Date(coupon.valid_from) > now) {
        throw new Error('This coupon is not yet active');
      }
      if (coupon.valid_until && new Date(coupon.valid_until) < now) {
        throw new Error('This coupon has expired');
      }

      // Check usage limit
      if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
        throw new Error('This coupon has reached its usage limit');
      }

      // Check minimum order amount
      if (coupon.min_order_amount && amount < coupon.min_order_amount) {
        throw new Error(`Minimum order amount is ₹${coupon.min_order_amount}`);
      }

      // Calculate discount
      let discount = 0;
      if (coupon.discount_type === 'percentage') {
        discount = (amount * coupon.discount_value) / 100;
        if (coupon.max_discount && discount > coupon.max_discount) {
          discount = coupon.max_discount;
        }
      } else {
        discount = coupon.discount_value;
      }

      // Don't allow discount more than the amount
      if (discount > amount) {
        discount = amount;
      }

      return {
        coupon: coupon as Coupon,
        discount: Math.round(discount * 100) / 100,
        finalAmount: Math.round((amount - discount) * 100) / 100,
      };
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useCreateCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (couponData: Partial<Coupon>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('coupons')
        .insert({
          ...couponData,
          code: couponData.code?.toUpperCase(),
          created_by: user.id,
        } as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      toast.success('Coupon created successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useUpdateCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...couponData }: Partial<Coupon> & { id: string }) => {
      const { data, error } = await supabase
        .from('coupons')
        .update(couponData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      toast.success('Coupon updated successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('coupons')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      toast.success('Coupon deleted successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
