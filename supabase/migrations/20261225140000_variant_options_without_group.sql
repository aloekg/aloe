-- variant_options describes the product itself (scent, volume…) and is filled whether or not the
-- product is grouped yet. A group still needs them: it is what its buttons are made of.

alter table public.products drop constraint products_variant_pair;

alter table public.products add constraint products_variant_options check (
  (variant_group is null or variant_options is not null)
  and (variant_options is null or jsonb_typeof(variant_options) = 'object')
);
