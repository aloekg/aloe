-- Answers to frequent questions, written in /admin/faq and read by the shop assistant.
--
-- Only the service role reads or writes it: an answer may hold an instruction for the assistant that
-- is not meant to be read as it stands.
create table public.faq (
  id         bigint generated always as identity primary key,
  question   text not null check (char_length(question) between 1 and 200),
  answer     text not null check (char_length(answer) between 1 and 1000),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- RLS with no policy, as on search_queries.
alter table public.faq enable row level security;
revoke all on public.faq from anon, authenticated;
grant select, insert, update, delete on public.faq to service_role;
