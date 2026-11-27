-- Optional owner copy for the shipping page. Blank notes stay off the shop.

alter table public.store_settings
  add column shipping_note text,
  add column returns_note text;
