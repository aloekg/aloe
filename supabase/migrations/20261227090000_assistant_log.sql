-- What customers write to the assistant and what it gave back, read by the super-admin in
-- /admin/assistant. No user, IP or session: chat_id is a random number of one open chat, there only
-- to show its messages together. Phones and emails are cut out of the texts before they get here.
create table public.assistant_log (
  id          bigint generated always as identity primary key,
  chat_id     uuid not null,
  kind        text not null check (kind in ('question', 'list', 'photo')),
  question    text not null check (char_length(question) <= 3000),
  answer      text not null default '' check (char_length(answer) <= 1500),
  -- Names of the products shown with the answer.
  products    text[] not null default '{}',
  -- Lines of a shopping list nothing was found for.
  missing     text[] not null default '{}',
  ask_manager boolean not null default false,
  failed      boolean not null default false,
  created_at  timestamptz not null default now()
);

create index assistant_log_created_at_idx on public.assistant_log (created_at desc);

-- RLS with no policy: service role only.
alter table public.assistant_log enable row level security;
revoke all on public.assistant_log from anon, authenticated;
grant select, insert, delete on public.assistant_log to service_role;
