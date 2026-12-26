-- What customers think of the site itself, asked on the order success page. Product reviews are
-- separate: these are never shown to anyone but the shop.
--
-- One row per order, so the order's token is what lets someone write and a repeat replaces the answer.
create table public.site_feedback (
  id         bigint generated always as identity primary key,
  order_id   bigint not null unique references public.orders (id) on delete cascade,
  rating     smallint not null check (rating between 1 and 5),
  comment    text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);

-- RLS with no policy: service role only.
alter table public.site_feedback enable row level security;
revoke all on public.site_feedback from anon, authenticated;
grant select, insert, update, delete on public.site_feedback to service_role;
