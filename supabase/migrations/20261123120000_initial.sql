-- DREAM AFRICAN STORE catalog, checkout, and access control.
-- Amounts are integers in pesewas. One SKU is one size and colour.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Settings and delivery
-- ---------------------------------------------------------------------------

create table public.store_settings (
  id integer primary key default 1 check (id = 1),
  market_code text not null default 'GH',
  currency_code text not null default 'GHS',
  store_name text not null default 'DREAM AFRICAN STORE',
  contact_email text,
  contact_phone text,
  whatsapp text,
  instagram_url text,
  tiktok_url text,
  facebook_url text,
  pickup_enabled boolean not null default false,
  pickup_name text,
  pickup_address text,
  pickup_hours text,
  pickup_instructions text,
  reservation_ttl_minutes integer not null default 30 check (reservation_ttl_minutes between 5 and 240),
  low_stock_threshold integer not null default 2 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id) values (1);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  fee_pesewas integer not null check (fee_pesewas >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index delivery_zones_active_idx on public.delivery_zones (is_active, sort_order);

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index collections_one_featured_idx
  on public.collections (is_featured)
  where is_featured;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  fabric text not null default '',
  care text not null default '',
  fit_note text not null default '',
  category text not null check (category in ('dress', 'co_ord', 'top', 'skirt')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  size_guide jsonb not null default '[]'::jsonb,
  body_guide text not null default '',
  model_measurements text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_status_category_idx on public.products (status, category);
create index products_created_idx on public.products (created_at desc);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  colour_name text,
  storage_path text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index product_images_product_idx on public.product_images (product_id, sort_order);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique,
  size_label text not null,
  colour_name text not null,
  colour_hex text not null,
  price_pesewas integer not null check (price_pesewas >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (product_id, size_label, colour_name)
);

create index product_variants_product_idx on public.product_variants (product_id);

create table public.collection_products (
  collection_id uuid not null references public.collections (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  sort_order integer not null default 0,
  primary key (collection_id, product_id)
);

create table public.variant_stock (
  variant_id uuid primary key references public.product_variants (id) on delete cascade,
  on_hand integer not null default 0 check (on_hand >= 0),
  updated_at timestamptz not null default now()
);

create table public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  delta integer not null check (delta <> 0),
  reason text not null check (char_length(reason) between 2 and 300),
  on_hand_after integer not null check (on_hand_after >= 0),
  admin_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index stock_adjustments_variant_idx on public.stock_adjustments (variant_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Admin membership. Inserts are service-role only.
-- ---------------------------------------------------------------------------

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------

create sequence public.order_reference_seq start with 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  status_token_hash text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  fulfillment_type text not null check (fulfillment_type in ('delivery', 'pickup')),
  delivery_zone_id uuid references public.delivery_zones (id) on delete set null,
  zone_name text,
  town text,
  address_line text,
  landmark text,
  delivery_fee_pesewas integer not null default 0 check (delivery_fee_pesewas >= 0),
  subtotal_pesewas integer not null check (subtotal_pesewas >= 0),
  total_pesewas integer not null check (total_pesewas >= 0),
  currency_code text not null default 'GHS',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'cancelled')),
  fulfillment_status text not null default 'unfulfilled' check (
    fulfillment_status in ('unfulfilled', 'dispatched', 'ready_for_pickup', 'completed', 'cancelled')
  ),
  needs_review boolean not null default false,
  review_reason text,
  reservation_expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_created_idx on public.orders (created_at desc);
create index orders_payment_idx on public.orders (payment_status, fulfillment_status);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  sku text not null,
  size_label text not null,
  colour_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_pesewas integer not null check (unit_price_pesewas >= 0)
);

create index order_items_order_idx on public.order_items (order_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null check (provider in ('paystack', 'demo')),
  reference text not null unique,
  amount_pesewas integer not null check (amount_pesewas >= 0),
  currency_code text not null default 'GHS',
  status text not null default 'pending' check (status in ('pending', 'success', 'failed', 'abandoned')),
  provider_event_id text unique,
  verified_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index payments_order_idx on public.payments (order_id);

create table public.inventory_reservations (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  quantity integer not null check (quantity > 0),
  status text not null default 'held' check (status in ('held', 'consumed', 'released')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index inventory_reservations_variant_idx
  on public.inventory_reservations (variant_id, status, expires_at);
create index inventory_reservations_order_idx on public.inventory_reservations (order_id);

create table public.fulfillment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status text,
  to_status text not null,
  admin_user_id uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create index fulfillment_events_order_idx on public.fulfillment_events (order_id, created_at);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger store_settings_updated before update on public.store_settings
  for each row execute function public.set_updated_at();
create trigger collections_updated before update on public.collections
  for each row execute function public.set_updated_at();
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();
create trigger payments_updated before update on public.payments
  for each row execute function public.set_updated_at();

create or replace function public.held_quantity(p_variant_id uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(quantity), 0)::integer
  from public.inventory_reservations
  where variant_id = p_variant_id
    and status = 'held'
    and expires_at > now();
$$;

create or replace function public.release_expired_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  released integer;
begin
  update public.inventory_reservations
  set status = 'released'
  where status = 'held'
    and expires_at <= now();
  get diagnostics released = row_count;
  return released;
end;
$$;

-- Shoppers receive only a coarse availability label.
create or replace function public.variant_availability(ids uuid[])
returns table (variant_id uuid, availability text)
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
    end as availability
  from public.product_variants v
  join public.products p on p.id = v.product_id
  join public.variant_stock s on s.variant_id = v.id
  cross join public.store_settings settings
  where settings.id = 1
    and v.id = any(ids)
    and p.status = 'published'
    and v.active;
$$;

create or replace function public.apply_stock_adjustment(
  p_variant_id uuid,
  p_delta integer,
  p_reason text,
  p_admin_id uuid
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  current_on_hand integer;
  next_on_hand integer;
begin
  if p_delta = 0 then
    raise exception 'Stock adjustment cannot be zero';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 2 then
    raise exception 'A reason is required';
  end if;

  select on_hand into current_on_hand
  from public.variant_stock
  where variant_id = p_variant_id
  for update;

  if current_on_hand is null then
    raise exception 'Unknown variant';
  end if;

  next_on_hand := current_on_hand + p_delta;
  if next_on_hand < 0 then
    raise exception 'Stock cannot fall below zero';
  end if;

  update public.variant_stock
  set on_hand = next_on_hand, updated_at = now()
  where variant_id = p_variant_id;

  insert into public.stock_adjustments (variant_id, delta, reason, on_hand_after, admin_user_id)
  values (p_variant_id, p_delta, trim(p_reason), next_on_hand, p_admin_id);

  return next_on_hand;
end;
$$;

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
      return jsonb_build_object('ok', false, 'code', 'invalid_input', 'message', 'Delivery zone, town, and address are required.');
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

  -- Lock every requested SKU in a stable order so two checkouts cannot oversell.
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

  expires_at := now() + make_interval(mins => settings.reservation_ttl_minutes);
  new_reference := 'DAS-' || lpad(nextval('public.order_reference_seq')::text, 4, '0');
  payment_reference := 'daspay_' || replace(gen_random_uuid()::text, '-', '');

  insert into public.orders (
    reference, status_token_hash, customer_name, customer_email, customer_phone,
    fulfillment_type, delivery_zone_id, zone_name, town, address_line, landmark,
    delivery_fee_pesewas, subtotal_pesewas, total_pesewas, currency_code,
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
    subtotal + fee,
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
  values (new_order_id, p_provider, payment_reference, subtotal + fee, settings.currency_code, 'pending');

  return jsonb_build_object(
    'ok', true,
    'order_id', new_order_id,
    'reference', new_reference,
    'payment_reference', payment_reference,
    'subtotal_pesewas', subtotal,
    'delivery_fee_pesewas', fee,
    'total_pesewas', subtotal + fee,
    'currency_code', settings.currency_code,
    'expires_at', expires_at
  );
end;
$$;

create or replace function public.confirm_payment(
  p_reference text,
  p_provider_status text,
  p_amount integer,
  p_currency text,
  p_payload jsonb default '{}'::jsonb,
  p_event_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  payment public.payments%rowtype;
  ord public.orders%rowtype;
  reservation record;
  item record;
  available integer;
  can_allocate boolean := true;
  held_count integer := 0;
  consumed_count integer := 0;
begin
  if p_event_id is not null and exists (
    select 1 from public.payments where provider_event_id = p_event_id and reference <> p_reference
  ) then
    return jsonb_build_object('ok', true, 'already_confirmed', true, 'message', 'Event already recorded.');
  end if;

  select * into payment
  from public.payments
  where reference = p_reference
  for update;

  if payment.id is null then
    return jsonb_build_object('ok', false, 'code', 'unknown_payment', 'message', 'Unknown payment reference.');
  end if;

  select * into ord from public.orders where id = payment.order_id for update;

  if payment.status = 'success' and ord.payment_status = 'paid' then
    return jsonb_build_object(
      'ok', true,
      'already_confirmed', true,
      'order_id', ord.id,
      'reference', ord.reference,
      'payment_status', ord.payment_status,
      'needs_review', ord.needs_review
    );
  end if;

  if p_provider_status = 'pending' then
    update public.payments
    set verified_payload = p_payload
    where id = payment.id;
    return jsonb_build_object('ok', true, 'pending', true, 'order_id', ord.id, 'reference', ord.reference);
  end if;

  if p_provider_status in ('failed', 'abandoned') then
    if ord.payment_status = 'paid' then
      return jsonb_build_object('ok', true, 'already_confirmed', true, 'order_id', ord.id, 'reference', ord.reference);
    end if;
    update public.payments
    set status = case when p_provider_status = 'abandoned' then 'abandoned' else 'failed' end,
        verified_payload = p_payload,
        provider_event_id = coalesce(provider_event_id, p_event_id)
    where id = payment.id;
    update public.orders
    set payment_status = case when p_provider_status = 'abandoned' then 'cancelled' else 'failed' end,
        fulfillment_status = 'cancelled'
    where id = ord.id;
    update public.inventory_reservations
    set status = 'released'
    where order_id = ord.id and status = 'held';
    return jsonb_build_object(
      'ok', true,
      'order_id', ord.id,
      'reference', ord.reference,
      'payment_status', case when p_provider_status = 'abandoned' then 'cancelled' else 'failed' end
    );
  end if;

  if p_provider_status <> 'success' then
    return jsonb_build_object('ok', false, 'code', 'invalid_input', 'message', 'Unsupported payment status.');
  end if;

  if p_amount is distinct from ord.total_pesewas or upper(coalesce(p_currency, '')) <> ord.currency_code then
    update public.payments
    set verified_payload = p_payload,
        provider_event_id = coalesce(provider_event_id, p_event_id)
    where id = payment.id;
    update public.orders
    set needs_review = true,
        review_reason = 'Payment verification did not match the order total or currency.'
    where id = ord.id;
    return jsonb_build_object(
      'ok', false,
      'code', 'amount_mismatch',
      'order_id', ord.id,
      'message', 'The payment amount did not match this order.'
    );
  end if;

  select count(*) into held_count
  from public.inventory_reservations
  where order_id = ord.id and status = 'held';

  select count(*) into consumed_count
  from public.inventory_reservations
  where order_id = ord.id and status = 'consumed';

  if consumed_count > 0 and held_count = 0 then
    update public.payments
    set status = 'success', verified_payload = p_payload, provider_event_id = coalesce(provider_event_id, p_event_id)
    where id = payment.id;
    update public.orders set payment_status = 'paid' where id = ord.id;
    return jsonb_build_object('ok', true, 'already_confirmed', true, 'order_id', ord.id, 'reference', ord.reference);
  end if;

  if held_count > 0 then
    -- Lock reservation rows and their stock, then consume exactly once.
    perform 1
    from public.inventory_reservations
    where order_id = ord.id and status = 'held'
    order by variant_id
    for update;

    can_allocate := true;
    for reservation in
      select r.variant_id, r.quantity, s.on_hand
      from public.inventory_reservations r
      join public.variant_stock s on s.variant_id = r.variant_id
      where r.order_id = ord.id and r.status = 'held'
      order by r.variant_id
      for update of s
    loop
      if reservation.on_hand < reservation.quantity then
        can_allocate := false;
      end if;
    end loop;

    if not can_allocate then
      update public.payments
      set status = 'success', verified_payload = p_payload, provider_event_id = coalesce(provider_event_id, p_event_id)
      where id = payment.id;
      update public.orders
      set payment_status = 'paid',
          needs_review = true,
          review_reason = 'Payment succeeded, but the reserved pieces are no longer in stock. Review this order before fulfilling it.'
      where id = ord.id;
      return jsonb_build_object('ok', true, 'needs_review', true, 'order_id', ord.id, 'reference', ord.reference);
    end if;

    for reservation in
      select id, variant_id, quantity
      from public.inventory_reservations
      where order_id = ord.id and status = 'held'
      order by variant_id
    loop
      update public.variant_stock
      set on_hand = on_hand - reservation.quantity, updated_at = now()
      where variant_id = reservation.variant_id;

      insert into public.stock_adjustments (variant_id, delta, reason, on_hand_after, admin_user_id)
      select reservation.variant_id, -reservation.quantity, 'Payment confirmed ' || ord.reference, on_hand, null
      from public.variant_stock where variant_id = reservation.variant_id;

      update public.inventory_reservations
      set status = 'consumed'
      where id = reservation.id;
    end loop;

    update public.payments
    set status = 'success', verified_payload = p_payload, provider_event_id = coalesce(provider_event_id, p_event_id)
    where id = payment.id;
    update public.orders
    set payment_status = 'paid', needs_review = false, review_reason = null
    where id = ord.id;

    return jsonb_build_object('ok', true, 'order_id', ord.id, 'reference', ord.reference, 'payment_status', 'paid');
  end if;

  -- Holds were already released. Try to allocate the purchased SKUs now.
  can_allocate := true;
  for item in
    select oi.variant_id, oi.quantity, s.on_hand
    from public.order_items oi
    join public.variant_stock s on s.variant_id = oi.variant_id
    where oi.order_id = ord.id
    order by oi.variant_id
    for update of s
  loop
    available := item.on_hand - public.held_quantity(item.variant_id);
    if item.variant_id is null or available < item.quantity then
      can_allocate := false;
    end if;
  end loop;

  update public.payments
  set status = 'success', verified_payload = p_payload, provider_event_id = coalesce(provider_event_id, p_event_id)
  where id = payment.id;

  if not can_allocate or exists (
    select 1 from public.order_items where order_id = ord.id and variant_id is null
  ) then
    update public.orders
    set payment_status = 'paid',
        needs_review = true,
        review_reason = 'Payment succeeded after the reservation expired, and the piece is no longer available.'
    where id = ord.id;
    return jsonb_build_object('ok', true, 'needs_review', true, 'order_id', ord.id, 'reference', ord.reference);
  end if;

  for item in
    select variant_id, quantity
    from public.order_items
    where order_id = ord.id
    order by variant_id
  loop
    update public.variant_stock
    set on_hand = on_hand - item.quantity, updated_at = now()
    where variant_id = item.variant_id;

    insert into public.stock_adjustments (variant_id, delta, reason, on_hand_after, admin_user_id)
    select item.variant_id, -item.quantity, 'Late payment allocated ' || ord.reference, on_hand, null
    from public.variant_stock where variant_id = item.variant_id;

    insert into public.inventory_reservations (variant_id, order_id, quantity, status, expires_at)
    values (item.variant_id, ord.id, item.quantity, 'consumed', now());
  end loop;

  update public.orders
  set payment_status = 'paid', needs_review = false, review_reason = null
  where id = ord.id;

  return jsonb_build_object('ok', true, 'order_id', ord.id, 'reference', ord.reference, 'payment_status', 'paid', 'allocated_late', true);
end;
$$;

create or replace function public.mark_fulfillment(
  p_order_id uuid,
  p_to_status text,
  p_admin_id uuid,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ord public.orders%rowtype;
begin
  if p_admin_id is null or not exists (select 1 from public.admin_users where user_id = p_admin_id) then
    return jsonb_build_object('ok', false, 'code', 'forbidden', 'message', 'Only a store owner can update fulfilment.');
  end if;

  select * into ord from public.orders where id = p_order_id for update;
  if ord.id is null then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'message', 'Order not found.');
  end if;
  if ord.payment_status <> 'paid' then
    return jsonb_build_object('ok', false, 'code', 'not_eligible', 'message', 'Only paid orders can be fulfilled.');
  end if;
  if ord.needs_review then
    return jsonb_build_object('ok', false, 'code', 'needs_review', 'message', 'Resolve the stock review before fulfilling this order.');
  end if;

  if ord.fulfillment_type = 'delivery' and p_to_status = 'dispatched' and ord.fulfillment_status = 'unfulfilled' then
    null;
  elsif ord.fulfillment_type = 'delivery' and p_to_status = 'completed' and ord.fulfillment_status = 'dispatched' then
    null;
  elsif ord.fulfillment_type = 'pickup' and p_to_status = 'ready_for_pickup' and ord.fulfillment_status = 'unfulfilled' then
    null;
  elsif ord.fulfillment_type = 'pickup' and p_to_status = 'completed' and ord.fulfillment_status = 'ready_for_pickup' then
    null;
  else
    return jsonb_build_object('ok', false, 'code', 'not_eligible', 'message', 'That fulfilment step is not available for this order.');
  end if;

  insert into public.fulfillment_events (order_id, from_status, to_status, admin_user_id, note)
  values (ord.id, ord.fulfillment_status, p_to_status, p_admin_id, nullif(trim(coalesce(p_note, '')), ''));

  update public.orders set fulfillment_status = p_to_status where id = ord.id;

  return jsonb_build_object('ok', true, 'order_id', ord.id, 'fulfillment_status', p_to_status);
end;
$$;

create or replace function public.admin_dashboard_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with held as (
    select variant_id, coalesce(sum(quantity), 0)::integer as qty
    from public.inventory_reservations
    where status = 'held' and expires_at > now()
    group by variant_id
  ),
  low as (
    select v.id
    from public.product_variants v
    join public.products p on p.id = v.product_id
    join public.variant_stock s on s.variant_id = v.id
    left join held h on h.variant_id = v.id
    cross join public.store_settings settings
    where settings.id = 1
      and p.status = 'published'
      and v.active
      and (s.on_hand - coalesce(h.qty, 0)) <= settings.low_stock_threshold
  )
  select jsonb_build_object(
    'paid_sales_pesewas', coalesce((select sum(total_pesewas) from public.orders where payment_status = 'paid'), 0),
    'paid_order_count', (select count(*) from public.orders where payment_status = 'paid'),
    'awaiting_count', (
      select count(*) from public.orders
      where payment_status = 'paid'
        and fulfillment_status in ('unfulfilled', 'dispatched', 'ready_for_pickup')
    ),
    'low_stock_count', (select count(*) from low),
    'review_count', (select count(*) from public.orders where needs_review)
  );
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke all on table
  public.store_settings,
  public.delivery_zones,
  public.collections,
  public.products,
  public.product_images,
  public.product_variants,
  public.collection_products,
  public.variant_stock,
  public.stock_adjustments,
  public.admin_users,
  public.orders,
  public.order_items,
  public.payments,
  public.inventory_reservations,
  public.fulfillment_events
from public, anon, authenticated;

grant select on table
  public.store_settings,
  public.delivery_zones,
  public.collections,
  public.products,
  public.product_images,
  public.product_variants,
  public.collection_products
to anon, authenticated;

grant select, insert, update, delete on table
  public.store_settings,
  public.delivery_zones,
  public.collections,
  public.products,
  public.product_images,
  public.product_variants,
  public.collection_products,
  public.variant_stock,
  public.stock_adjustments,
  public.admin_users,
  public.orders,
  public.order_items,
  public.payments,
  public.inventory_reservations,
  public.fulfillment_events
to service_role;

revoke all on function public.held_quantity(uuid) from public, anon, authenticated;
revoke all on function public.release_expired_reservations() from public, anon, authenticated;
revoke all on function public.variant_availability(uuid[]) from public;
revoke all on function public.apply_stock_adjustment(uuid, integer, text, uuid) from public, anon, authenticated;
revoke all on function public.create_pending_order(jsonb, jsonb, text, uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.confirm_payment(text, text, integer, text, jsonb, text) from public, anon, authenticated;
revoke all on function public.mark_fulfillment(uuid, text, uuid, text) from public, anon, authenticated;
revoke all on function public.admin_dashboard_stats() from public, anon, authenticated;

grant execute on function public.variant_availability(uuid[]) to anon, authenticated, service_role;
grant execute on function public.release_expired_reservations() to service_role;
grant execute on function public.apply_stock_adjustment(uuid, integer, text, uuid) to service_role;
grant execute on function public.create_pending_order(jsonb, jsonb, text, uuid, text, text, text, text, text) to service_role;
grant execute on function public.confirm_payment(text, text, integer, text, jsonb, text) to service_role;
grant execute on function public.mark_fulfillment(uuid, text, uuid, text) to service_role;
grant execute on function public.admin_dashboard_stats() to service_role;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.store_settings enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.collection_products enable row level security;
alter table public.variant_stock enable row level security;
alter table public.stock_adjustments enable row level security;
alter table public.admin_users enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.inventory_reservations enable row level security;
alter table public.fulfillment_events enable row level security;

create policy store_settings_public_read on public.store_settings
  for select to anon, authenticated
  using (true);

create policy delivery_zones_public_read on public.delivery_zones
  for select to anon, authenticated
  using (is_active);

create policy collections_public_read on public.collections
  for select to anon, authenticated
  using (published);

create policy products_public_read on public.products
  for select to anon, authenticated
  using (status = 'published');

create policy product_images_public_read on public.product_images
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'published'
    )
  );

create policy product_variants_public_read on public.product_variants
  for select to anon, authenticated
  using (
    active and exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'published'
    )
  );

create policy collection_products_public_read on public.collection_products
  for select to anon, authenticated
  using (
    exists (select 1 from public.collections c where c.id = collection_id and c.published)
    and exists (select 1 from public.products p where p.id = product_id and p.status = 'published')
  );

-- Private tables have RLS enabled and no policies for anon or authenticated.
-- variant_stock, stock_adjustments, admin_users, orders, order_items, payments,
-- inventory_reservations, and fulfillment_events stay closed.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- No storage policies: the browser cannot read or upload product images.
-- The Next.js server uses the service role after an admin or publication check.
