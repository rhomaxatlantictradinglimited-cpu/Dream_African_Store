-- The sample development note was showing to shoppers. Pickup instructions stay blank until the owner writes them.

update public.store_settings
set pickup_instructions = null
where pickup_instructions like '%local development%';
