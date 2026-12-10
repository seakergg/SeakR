-- Notification recipients may only change the read marker.
REVOKE UPDATE ON public.seakr_notifications FROM authenticated;
GRANT UPDATE (read_at) ON public.seakr_notifications TO authenticated;
