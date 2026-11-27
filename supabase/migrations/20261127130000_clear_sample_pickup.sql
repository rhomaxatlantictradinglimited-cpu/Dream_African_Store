-- Remove the placeholder pickup address so the storefront does not show a fake studio.

update public.store_settings
set
  pickup_address = null,
  pickup_hours = null,
  pickup_instructions = null,
  pickup_name = null
where id = 1
  and pickup_address = 'Sample studio, United States';
