import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { createHmac } from 'node:crypto';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VerifyPaymentRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  eventId: string;
  attendeeName: string;
  attendeeEmail: string;
  enrollmentNumber?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')!;

    // Validate auth
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Verify the user token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error('Auth error:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      eventId,
      attendeeName,
      attendeeEmail,
      enrollmentNumber,
    }: VerifyPaymentRequest = await req.json();

    console.log('Verifying payment:', { razorpay_order_id, razorpay_payment_id, eventId });

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = createHmac('sha256', razorpayKeySecret)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      console.error('Signature verification failed');
      return new Response(
        JSON.stringify({ error: 'Payment verification failed - invalid signature' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Signature verified successfully');

    // Fetch payment details from Razorpay to get payment method
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')!;
    const paymentDetailsResponse = await fetch(
      `https://api.razorpay.com/v1/payments/${razorpay_payment_id}`,
      {
        headers: {
          'Authorization': `Basic ${btoa(`${razorpayKeyId}:${razorpayKeySecret}`)}`,
        },
      }
    );

    let paymentMethod = 'unknown';
    if (paymentDetailsResponse.ok) {
      const paymentDetails = await paymentDetailsResponse.json();
      paymentMethod = paymentDetails.method || 'unknown';
      console.log('Payment method:', paymentMethod);
    }

    // Update payment record
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .update({
        razorpay_payment_id,
        razorpay_signature,
        status: 'completed',
        payment_method: paymentMethod,
      })
      .eq('razorpay_order_id', razorpay_order_id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (paymentError) {
      console.error('Payment update error:', paymentError);
      return new Response(
        JSON.stringify({ error: 'Failed to update payment record' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Payment record updated:', payment.id);

    // Get event details for amount
    const { data: event } = await supabase
      .from('events')
      .select('price')
      .eq('id', eventId)
      .single();

    // Generate ticket code
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let ticketCode = 'ITM-';
    for (let i = 0; i < 8; i++) {
      ticketCode += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    // Create registration after successful payment
    const { data: registration, error: registrationError } = await supabase
      .from('event_registrations')
      .insert({
        event_id: eventId,
        user_id: user.id,
        attendee_name: attendeeName,
        attendee_email: attendeeEmail,
        enrollment_number: enrollmentNumber || null,
        amount_paid: event?.price || payment.amount,
        ticket_code: ticketCode,
        status: 'confirmed',
      })
      .select()
      .single();

    if (registrationError) {
      console.error('Registration error:', registrationError);
      // If duplicate registration, still consider it a success
      if (registrationError.code === '23505') {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Payment verified. You are already registered for this event.',
            paymentId: payment.id,
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ error: 'Failed to create registration' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update payment with registration ID
    await supabase
      .from('payments')
      .update({ registration_id: registration.id })
      .eq('id', payment.id);

    console.log('Registration created:', registration.id);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payment verified and registration completed',
        registration: {
          id: registration.id,
          ticketCode: registration.ticket_code,
          attendeeName: registration.attendee_name,
          attendeeEmail: registration.attendee_email,
        },
        paymentId: payment.id,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error verifying payment:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
