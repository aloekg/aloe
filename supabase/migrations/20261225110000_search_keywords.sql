-- Smart search, stage 1: words a shopper types that the product name does not contain.

alter table public.products add column search_keywords text;

-- What search reads: name and keywords, lower-cased, ё folded to е.
alter table public.products add column search_text text
  generated always as (replace(lower(coalesce(name, '') || ' ' || coalesce(search_keywords, '')), 'ё', 'е')) stored;

-- Products whose search_text holds every term. `fuzzy` accepts a near match instead, for typos.
-- Ordered by how many terms the name itself holds, so keyword-only matches come after; a caller's own
-- order replaces this one. position() rather than LIKE, so a term needs no escaping. A sequential
-- scan on purpose: the catalogue is a few thousand rows.
create function public.search_products(terms text[], fuzzy boolean default false)
  returns setof public.products
  language sql
  stable
  set search_path = public, pg_catalog
as $$
  select p.*
    from public.products p
   where p.published
     and cardinality(terms) between 1 and 8
     and not exists (
       select 1 from unnest(terms) as t
        where case when fuzzy
                then public.word_similarity(t, p.search_text) < 0.45
                else position(t in p.search_text) = 0
              end
     )
   order by (select count(*) from unnest(terms) as t where position(t in replace(lower(p.name), 'ё', 'е')) > 0) desc,
            p.name,
            p.id;
$$;

revoke all on function public.search_products(text[], boolean) from public;
grant execute on function public.search_products(text[], boolean) to anon, authenticated, service_role;
