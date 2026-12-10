-- Allow private Workspace notes, documents and tasks to be shared in direct chat.
-- Preserve the existing text, recipe, chess and chess-invite message types.
alter table public.seakr_messages
  drop constraint if exists seakr_messages_message_type_check;

alter table public.seakr_messages
  add constraint seakr_messages_message_type_check
  check (message_type in ('text', 'recipe', 'chess', 'chess_invite', 'workspace'));
