-- Shoes, wigs, beauty, and accessories are shopping destinations. Allow those categories on products.

alter table public.products
  drop constraint if exists products_category_check;

alter table public.products
  add constraint products_category_check
  check (category in ('dress', 'co_ord', 'top', 'skirt', 'shoe', 'wig', 'beauty', 'accessory'));
