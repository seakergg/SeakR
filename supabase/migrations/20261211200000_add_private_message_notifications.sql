-- Add private-message notifications to the unified notification feed.
alter table public.seakr_notifications
  add column if not exists message_id uuid references public.seakr_messages(id) on delete cascade;

alter table public.seakr_notifications
  drop constraint if exists seakr_notifications_kind_check;
alter table public.seakr_notifications
  add constraint seakr_notifications_kind_check
  check (kind = any(array[
    'follow','reaction','comment',
    'community_invite','community_invite_accepted','community_invite_declined','community_role',
    'pulse_invite','pulse_response','message'
  ]));

create index if not exists seakr_notifications_message_id_idx
  on public.seakr_notifications(message_id)
  where message_id is not null;

create or replace function seakr_private.notify_private_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.sender_id is null or new.recipient_id is null or new.sender_id = new.recipient_id then
    return new;
  end if;

  insert into public.seakr_notifications(recipient_id, actor_id, kind, message_id)
  values (new.recipient_id, new.sender_id, 'message', new.id);

  return new;
end;
$$;

drop trigger if exists seakr_message_notification on public.seakr_messages;
create trigger seakr_message_notification
after insert on public.seakr_messages
for each row execute function seakr_private.notify_private_message();

comment on function seakr_private.notify_private_message() is
  'Creates a recipient-only notification after a private message is inserted.';
