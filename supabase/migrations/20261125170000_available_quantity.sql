-- Shoppers can choose a quantity up to what is actually free.
-- The number is capped at 10, which is also the bag limit, so larger
-- warehouse counts stay private.
drop function if exists public.variant_availability(uuid[]);

create function public.variant_availability(ids uuid[])
returns table (variant_id uuid, availability text, available integer)
language sql
stable
security definer
set search_path = public
as $$
  select
    v.id,
    case
      when (s.on_hand - public.held_quantity(v.id)) <= 0 then 'sold_out'
      when (s.on_hand - public.held_quantity(v.id)) <= settings.low_stock_threshold then 'low'
      else 'in_stock'
    end as availability,
    least(greatest(s.on_hand - public.held_quantity(v.id), 0), 10)::integer as available
  from public.product_variants v
  join public.products p on p.id = v.product_id
  join public.variant_stock s on s.variant_id = v.id
  cross join public.store_settings settings
  where settings.id = 1
    and v.id = any(ids)
    and p.status = 'published'
    and v.active;
$$;

revoke all on function public.variant_availability(uuid[]) from public;
grant execute on function public.variant_availability(uuid[]) to anon, authenticated, service_role;
