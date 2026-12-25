-- Variants of one product (scent, volume…). Each stays its own product with its own price, photo and URL;
-- the group only links them so one product page can offer the others.

alter table public.products
  add column variant_group uuid,
  add column variant_options jsonb;

-- Both or neither, and the options are a { "Аромат": "Ваниль" } object.
alter table public.products add constraint products_variant_pair check (
  (variant_group is null) = (variant_options is null)
  and (variant_options is null or jsonb_typeof(variant_options) = 'object')
);

create index products_variant_group_idx on public.products (variant_group) where variant_group is not null;
