drop policy if exists "Pulse participants read suggestions" on public.seakr_pulse_places;
create policy "Pulse participants read suggestions" on public.seakr_pulse_places for select to authenticated
using (exists(select 1 from public.seakr_pulse_participants p where p.event_id=seakr_pulse_places.event_id and p.user_id=(select auth.uid())));