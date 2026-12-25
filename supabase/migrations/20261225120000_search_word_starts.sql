-- Search matches from the start of a word: "жир" must not find "инжир". And a product holding the
-- query as a phrase ("от жира") comes before one that merely holds its stem.

drop function public.search_products(text[], boolean);
alter table public.products drop column search_text;

-- Words only, each preceded by one space, so position(' ' || term) means "a word starts with term".
alter table public.products add column search_text text
  generated always as (
    ' ' || regexp_replace(
      replace(lower(coalesce(name, '') || ' ' || coalesce(search_keywords, '')), 'ё', 'е'),
      '[^a-zа-я0-9+]+', ' ', 'g'
    )
  ) stored;

-- Products whose search_text holds every term. `fuzzy` accepts a near match instead, for typos.
-- Order: the whole phrase first, then terms found in the name itself, then by name; a caller's own
-- order replaces this one. A sequential scan on purpose: the catalogue is a few thousand rows.
create function public.search_products(terms text[], fuzzy boolean default false, phrase text default '')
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
                else position(' ' || t in p.search_text) = 0
              end
     )
   order by (phrase <> '' and position(' ' || phrase in p.search_text) > 0) desc,
            (select count(*) from unnest(terms) as t
              where position(' ' || t in ' ' || replace(lower(p.name), 'ё', 'е')) > 0) desc,
            p.name,
            p.id;
$$;

revoke all on function public.search_products(text[], boolean, text) from public;
grant execute on function public.search_products(text[], boolean, text) to anon, authenticated, service_role;
