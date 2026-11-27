-- Switch the storefront market to the United States.
-- Amounts stay integer cents. Sample pickup is not a real street address.

alter table public.store_settings alter column market_code set default 'US';
alter table public.store_settings alter column currency_code set default 'USD';
alter table public.orders alter column currency_code set default 'USD';
alter table public.payments alter column currency_code set default 'USD';

update public.store_settings
set
  market_code = 'US',
  currency_code = 'USD',
  pickup_address = null,
  pickup_hours = null,
  pickup_instructions = null,
  pickup_name = null
where id = 1
  and market_code = 'GH';

update public.delivery_zones set name = 'Contiguous United States' where name = 'Accra';
update public.delivery_zones set name = 'Alaska and Hawaii' where name = 'Tema';
update public.delivery_zones set name = 'U.S. territories' where name = 'Kumasi';

update public.products
set body_guide = 'These figures are garment measurements in inches, not body measurements. Compare them with your own measurements. If you are between sizes, choose the larger size.'
where body_guide like '%centimetres%';

update public.products
set model_measurements = 'The model is 5 ft 9 in, with a 33 in bust, 26 in waist and 36 in hip, and wears size S.'
where model_measurements like '%175 cm%';

update public.orders set currency_code = 'USD' where currency_code = 'GHS';
update public.payments set currency_code = 'USD' where currency_code = 'GHS';
