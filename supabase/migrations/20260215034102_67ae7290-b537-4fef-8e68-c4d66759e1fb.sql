
-- Allow admins to delete registrations
CREATE POLICY "Admins can delete registrations"
ON public.event_registrations
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));
