-- Sales tax is an owner-set rate on merchandise. Shipping is not taxed.
-- The rate is thousandths of a percent: 8875 means 8.875%. Zero adds nothing.

alter table public.store_settings
  add column sales_tax_millipercent integer not null default 0
  check (sales_tax_millipercent >= 0 and sales_tax_millipercent <= 25000);

alter table public.orders
  add column tax_pesewas integer not null default 0
  check (tax_pesewas >= 0);

create or replace function public.create_pending_order(
  p_customer jsonb,
  p_lines jsonb,
  p_fulfillment_type text,
  p_delivery_zone_id uuid,
  p_town text,
  p_address text,
  p_landmark text,
  p_token_hash text,
  p_provider text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  settings public.store_settings%rowtype;
  zone public.delivery_zones%rowtype;
  line record;
  available integer;
  subtotal integer := 0;
  fee integer := 0;
  tax integer := 0;
  total integer := 0;
  new_order_id uuid;
  new_reference text;
  payment_reference text;
  expires_at timestamptz;
  line_map jsonb := '{}'::jsonb;
  requested_count integer := 0;
  matched_count integer := 0;
begin
  perform public.release_expired_reservations();

  if p_provider not in ('demo', 'paystack') then
    return jsonb_build_object('ok', false, 'code', 'invalid_input', 'message', 'Unknown payment provider.');
  end if;
  if p_token_hash is null or char_length(p_token_hash) < 32 then
    return jsonb_build_object('ok', false, 'code', 'invalid_input', 'message', 'Missing order access token.');
  end if;
  if coalesce(p_customer->>'name', '') = '' or coalesce(p_customer->>'email', '') = '' or coalesce(p_customer->>'phone', '') = '' then
    return jsonb_build_object('ok', false, 'code', 'invalid_input', 'message', 'Name, email, and phone are required.');
  end if;
  if p_fulfillment_type not in ('delivery', 'pickup') then
    return jsonb_build_object('ok', false, 'code', 'invalid_input', 'message', 'Choose delivery or pickup.');
  end if;

  select * into settings from public.store_settings where id = 1;

  if p_fulfillment_type = 'pickup' then
    if not settings.pickup_enabled or coalesce(settings.pickup_address, '') = '' then
      return jsonb_build_object('ok', false, 'code', 'pickup_unavailable', 'message', 'Pickup is not available right now.');
    end if;
    fee := 0;
  else
    if p_delivery_zone_id is null or coalesce(trim(p_town), '') = '' or coalesce(trim(p_address), '') = '' then
      return jsonb_build_object('ok', false, 'code', 'invalid_input', 'message', 'A delivery zone, street address, city, state, and ZIP code are required.');
    end if;
    select * into zone from public.delivery_zones where id = p_delivery_zone_id and is_active;
    if zone.id is null then
      return jsonb_build_object('ok', false, 'code', 'zone_unavailable', 'message', 'That delivery zone is not available.');
    end if;
    fee := zone.fee_pesewas;
  end if;

  select coalesce(jsonb_object_agg(variant_id::text, quantity), '{}'::jsonb), count(*)
  into line_map, requested_count
  from (
    select (entry->>'variant_id')::uuid as variant_id, sum((entry->>'quantity')::integer) as quantity
    from jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) entry
    where entry ? 'variant_id'
    group by (entry->>'variant_id')::uuid
  ) requested;

  if requested_count = 0 then
    return jsonb_build_object('ok', false, 'code', 'empty_bag', 'message', 'Your bag is empty.');
  end if;

  if exists (
    select 1 from jsonb_each_text(line_map) entry
    where entry.value::integer < 1 or entry.value::integer > 10
  ) then
    return jsonb_build_object('ok', false, 'code', 'invalid_input', 'message', 'Each piece must have a quantity between 1 and 10.');
  end if;

  perform 1
  from public.variant_stock
  where variant_id in (select key::uuid from jsonb_each_text(line_map))
  order by variant_id
  for update;

  select count(*) into matched_count
  from jsonb_each_text(line_map) requested
  join public.product_variants v on v.id = requested.key::uuid
  join public.variant_stock s on s.variant_id = v.id;

  if matched_count <> requested_count then
    return jsonb_build_object(
      'ok', false,
      'code', 'unavailable',
      'message', 'A piece in your bag is no longer available.'
    );
  end if;

  for line in
    select
      requested.key::uuid as variant_id,
      requested.value::integer as quantity,
      v.sku,
      v.size_label,
      v.colour_name,
      v.price_pesewas,
      v.active,
      p.name as product_name,
      p.status as product_status,
      s.on_hand
    from jsonb_each_text(line_map) requested
    join public.product_variants v on v.id = requested.key::uuid
    join public.products p on p.id = v.product_id
    join public.variant_stock s on s.variant_id = v.id
    order by requested.key
  loop
    available := line.on_hand - public.held_quantity(line.variant_id);
    if line.product_status <> 'published' or not line.active or available < line.quantity then
      return jsonb_build_object(
        'ok', false,
        'code', 'unavailable',
        'variant_id', line.variant_id,
        'message', line.product_name || ' in ' || line.colour_name || ', size ' || line.size_label || ', does not have enough pieces available.'
      );
    end if;
    subtotal := subtotal + (line.price_pesewas * line.quantity);
  end loop;

  tax := round((subtotal::numeric * settings.sales_tax_millipercent) / 100000)::integer;
  total := subtotal + fee + tax;
  expires_at := now() + make_interval(mins => settings.reservation_ttl_minutes);
  new_reference := 'DAS-' || lpad(nextval('public.order_reference_seq')::text, 4, '0');
  payment_reference := 'daspay_' || replace(gen_random_uuid()::text, '-', '');

  insert into public.orders (
    reference, status_token_hash, customer_name, customer_email, customer_phone,
    fulfillment_type, delivery_zone_id, zone_name, town, address_line, landmark,
    delivery_fee_pesewas, subtotal_pesewas, tax_pesewas, total_pesewas, currency_code,
    reservation_expires_at
  ) values (
    new_reference,
    p_token_hash,
    trim(p_customer->>'name'),
    lower(trim(p_customer->>'email')),
    trim(p_customer->>'phone'),
    p_fulfillment_type,
    case when p_fulfillment_type = 'delivery' then zone.id else null end,
    case when p_fulfillment_type = 'delivery' then zone.name else null end,
    case when p_fulfillment_type = 'delivery' then trim(p_town) else null end,
    case when p_fulfillment_type = 'delivery' then trim(p_address) else null end,
    nullif(trim(coalesce(p_landmark, '')), ''),
    fee,
    subtotal,
    tax,
    total,
    settings.currency_code,
    expires_at
  ) returning id into new_order_id;

  insert into public.order_items (
    order_id, variant_id, product_name, sku, size_label, colour_name, quantity, unit_price_pesewas
  )
  select
    new_order_id, v.id, p.name, v.sku, v.size_label, v.colour_name, requested.value::integer, v.price_pesewas
  from jsonb_each_text(line_map) requested
  join public.product_variants v on v.id = requested.key::uuid
  join public.products p on p.id = v.product_id;

  insert into public.inventory_reservations (variant_id, order_id, quantity, status, expires_at)
  select key::uuid, new_order_id, value::integer, 'held', expires_at
  from jsonb_each_text(line_map);

  insert into public.payments (order_id, provider, reference, amount_pesewas, currency_code, status)
  values (new_order_id, p_provider, payment_reference, total, settings.currency_code, 'pending');

  return jsonb_build_object(
    'ok', true,
    'order_id', new_order_id,
    'reference', new_reference,
    'payment_reference', payment_reference,
    'subtotal_pesewas', subtotal,
    'delivery_fee_pesewas', fee,
    'tax_pesewas', tax,
    'total_pesewas', total,
    'currency_code', settings.currency_code,
    'expires_at', expires_at
  );
end;
$$;
