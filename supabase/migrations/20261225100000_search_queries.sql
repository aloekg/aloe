-- What customers search for, and what they find nothing for.
--
-- One row per settled search on /search. No user id, IP or session: the question is which words the
-- catalogue fails to answer, not who typed them. Only the service role reads or writes it.
create table public.search_queries (
  id         bigint generated always as identity primary key,
  query      text not null check (char_length(query) between 1 and 100),
  results    integer not null check (results >= 0),
  created_at timestamptz not null default now()
);

create index search_queries_created_at_idx on public.search_queries (created_at desc, id desc);

-- RLS with no policy, as on rate_limits.
alter table public.search_queries enable row level security;
revoke all on public.search_queries from anon, authenticated;
grant select, insert, delete on public.search_queries to service_role;
