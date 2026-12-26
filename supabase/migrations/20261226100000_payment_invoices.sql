-- Payment invoices («счет на оплату») for corporate customers.
--
-- One order, one invoice: the number is taken from a sequence on the first issue and kept on every
-- reissue, so the same document can be downloaded again after an edit. Numbering continues the
-- series the shop used on paper (508, 509, 510); to start elsewhere:
--   alter sequence public.invoice_number_seq restart with <n>;
create sequence public.invoice_number_seq start with 511;

alter table public.orders
  add column invoice_number integer unique,
  add column invoice_payer  text,
  add column invoiced_at    timestamptz;

-- A function because PostgREST cannot call nextval() inside an update. One statement, so two admins
-- pressing at once get the same number; coalesce() only draws from the sequence when there is none.
create function public.issue_payment_invoice(p_order_id integer, p_payer text)
  returns setof public.orders
  language sql
  set search_path = public, pg_catalog
as $$
  update public.orders
     set invoice_number = coalesce(invoice_number, nextval('public.invoice_number_seq')::integer),
         invoiced_at    = coalesce(invoiced_at, now()),
         invoice_payer  = p_payer
   where id = p_order_id
  returning *;
$$;

revoke all on sequence public.invoice_number_seq from public, anon, authenticated;
grant usage on sequence public.invoice_number_seq to service_role;
revoke all on function public.issue_payment_invoice(integer, text) from public, anon, authenticated;
grant execute on function public.issue_payment_invoice(integer, text) to service_role;
