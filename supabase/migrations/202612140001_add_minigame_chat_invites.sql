-- Allow SeakR Minigames challenge cards in the existing Messenger.
-- Keep every message type already supported by chat and Workspace sharing.
alter table public.seakr_messages
  drop constraint if exists seakr_messages_message_type_check;

alter table public.seakr_messages
  add constraint seakr_messages_message_type_check
  check (message_type in ('text', 'recipe', 'chess', 'chess_invite', 'workspace', 'minigame_invite'));
