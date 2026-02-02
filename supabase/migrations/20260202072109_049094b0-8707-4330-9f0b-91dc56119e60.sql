-- Create coupons table
CREATE TABLE public.coupons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC NOT NULL CHECK (discount_value > 0),
  max_discount NUMERIC, -- For percentage coupons, max cap
  min_order_amount NUMERIC DEFAULT 0,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE, -- NULL means all events
  usage_limit INTEGER, -- NULL means unlimited
  used_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  valid_from TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  valid_until TIMESTAMP WITH TIME ZONE,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create registration questions table
CREATE TABLE public.registration_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE, -- NULL means global
  question TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'text' CHECK (question_type IN ('text', 'textarea', 'select', 'checkbox', 'radio')),
  options JSONB DEFAULT '[]'::jsonb, -- For select/radio/checkbox options
  is_required BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create registration answers table
CREATE TABLE public.registration_answers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  registration_id UUID NOT NULL REFERENCES public.event_registrations(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.registration_questions(id) ON DELETE CASCADE,
  answer TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(registration_id, question_id)
);

-- Create coupon usage table to track who used what
CREATE TABLE public.coupon_usages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  registration_id UUID REFERENCES public.event_registrations(id) ON DELETE SET NULL,
  discount_applied NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(coupon_id, user_id, registration_id)
);

-- Enable RLS
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usages ENABLE ROW LEVEL SECURITY;

-- Coupons policies
CREATE POLICY "Anyone can view active coupons" ON public.coupons FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage coupons" ON public.coupons FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Registration questions policies
CREATE POLICY "Anyone can view active questions" ON public.registration_questions FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage questions" ON public.registration_questions FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Registration answers policies
CREATE POLICY "Users can insert own answers" ON public.registration_answers FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.event_registrations WHERE id = registration_id AND user_id = auth.uid())
);
CREATE POLICY "Users can view own answers" ON public.registration_answers FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.event_registrations WHERE id = registration_id AND user_id = auth.uid())
);
CREATE POLICY "Admins can view all answers" ON public.registration_answers FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

-- Coupon usages policies
CREATE POLICY "Users can view own coupon usage" ON public.coupon_usages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own coupon usage" ON public.coupon_usages FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all coupon usage" ON public.coupon_usages FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_coupons_updated_at BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_registration_questions_updated_at BEFORE UPDATE ON public.registration_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();