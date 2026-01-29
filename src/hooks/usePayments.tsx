import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface CreateOrderParams {
  amount: number;
  eventId: string;
  bookingType?: 'event' | 'hotel' | 'tour' | 'trip_plan';
  metadata?: Record<string, unknown>;
}

interface CreateOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  paymentId: string;
  keyId: string;
}

interface VerifyPaymentParams {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  eventId: string;
  attendeeName: string;
  attendeeEmail: string;
  enrollmentNumber?: string;
}

interface VerifyPaymentResponse {
  success: boolean;
  message: string;
  registration?: {
    id: string;
    ticketCode: string;
    attendeeName: string;
    attendeeEmail: string;
  };
  paymentId: string;
}

// Razorpay types
declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  close: () => void;
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

// Load Razorpay script
export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function useCreatePaymentOrder() {
  return useMutation({
    mutationFn: async (params: CreateOrderParams): Promise<CreateOrderResponse> => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('You must be logged in to make a payment');

      const response = await supabase.functions.invoke('razorpay-create-order', {
        body: {
          amount: params.amount,
          eventId: params.eventId,
          userId: session.user.id,
          bookingType: params.bookingType || 'event',
          metadata: params.metadata || {},
        },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to create payment order');
      }

      return response.data;
    },
  });
}

export function useVerifyPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: VerifyPaymentParams): Promise<VerifyPaymentResponse> => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('You must be logged in');

      const response = await supabase.functions.invoke('razorpay-verify-payment', {
        body: params,
      });

      if (response.error) {
        throw new Error(response.error.message || 'Payment verification failed');
      }

      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['events', variables.eventId, 'registration_count'] });
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
      toast.success(data.message || 'Payment successful!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

// Main hook to handle the complete payment flow
export function useRazorpayPayment() {
  const createOrder = useCreatePaymentOrder();
  const verifyPayment = useVerifyPayment();

  const initiatePayment = async (
    params: CreateOrderParams & {
      eventTitle: string;
      attendeeName: string;
      attendeeEmail: string;
      enrollmentNumber?: string;
      onSuccess?: (registration: VerifyPaymentResponse['registration']) => void;
      onCancel?: () => void;
    }
  ) => {
    try {
      // Load Razorpay script
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Failed to load payment gateway');
      }

      // Create order
      const orderData = await createOrder.mutateAsync({
        amount: params.amount,
        eventId: params.eventId,
        bookingType: params.bookingType,
        metadata: params.metadata,
      });

      // Open Razorpay checkout
      const options: RazorpayOptions = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'Campus Events',
        description: params.eventTitle,
        order_id: orderData.orderId,
        handler: async (response: RazorpayResponse) => {
          try {
            const result = await verifyPayment.mutateAsync({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              eventId: params.eventId,
              attendeeName: params.attendeeName,
              attendeeEmail: params.attendeeEmail,
              enrollmentNumber: params.enrollmentNumber,
            });

            if (result.success && params.onSuccess) {
              params.onSuccess(result.registration);
            }
          } catch (error) {
            console.error('Verification error:', error);
          }
        },
        prefill: {
          name: params.attendeeName,
          email: params.attendeeEmail,
        },
        theme: {
          color: '#9333ea', // Primary purple color
        },
        modal: {
          ondismiss: () => {
            if (params.onCancel) {
              params.onCancel();
            }
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error('Payment initiation error:', error);
      throw error;
    }
  };

  return {
    initiatePayment,
    isCreatingOrder: createOrder.isPending,
    isVerifying: verifyPayment.isPending,
    isLoading: createOrder.isPending || verifyPayment.isPending,
  };
}
