-- Questions for the shop to answer in /admin/faq. An answer may now be empty; the assistant is given
-- only the questions that have one.
alter table public.faq drop constraint faq_answer_check;
alter table public.faq alter column answer set default '';
alter table public.faq add constraint faq_answer_check check (char_length(answer) <= 1000);

insert into public.faq (question) values
  ('Товары оригинальные? Откуда поставки?'),
  ('Есть ли самовывоз? Адрес и время'),
  ('Есть ли обычный магазин, куда можно прийти?'),
  ('Привезете сегодня? До какого времени нужно заказать?'),
  ('Что делать, если товара нет в наличии?'),
  ('Есть ли скидки или бонусы постоянным клиентам?'),
  ('Какие условия для юрлиц и опта? От какой суммы?'),
  ('Можно ли изменить или отменить заказ? До какого момента?'),
  ('Нужна ли предоплата при доставке в регионы?'),
  ('Можно ли заказать товар, которого нет на сайте?'),
  ('Есть ли подарочная упаковка или подарочные наборы?'),
  ('Что вы советуете для стирки детских вещей?');
