-- Local sample collection only. `supabase db reset` applies this file.
-- Product names, prices, and photography are fictional and meant to be replaced.

update public.store_settings
set
  pickup_enabled = true,
  pickup_name = null,
  market_code = 'US',
  currency_code = 'USD',
  sales_tax_millipercent = 0,
  pickup_address = null,
  pickup_hours = null,
  pickup_instructions = null
where id = 1;

insert into public.delivery_zones (id, name, fee_pesewas, is_active, sort_order)
values
  ('d0000000-0000-4000-8000-000000000001', 'Contiguous United States', 3500, true, 1),
  ('d0000000-0000-4000-8000-000000000002', 'Alaska and Hawaii', 4500, true, 2),
  ('d0000000-0000-4000-8000-000000000003', 'U.S. territories', 8000, true, 3);

create or replace function public.seed_sample_product(
  p_slug text,
  p_name text,
  p_description text,
  p_fabric text,
  p_care text,
  p_fit_note text,
  p_category text,
  p_status text,
  p_size_guide jsonb,
  p_model text,
  p_price integer,
  p_sku_prefix text,
  p_colours jsonb,
  p_sizes text[],
  p_stock jsonb,
  p_images jsonb,
  p_created_at timestamptz
) returns void
language plpgsql
as $$
declare
  new_product_id uuid;
  colour jsonb;
  size_name text;
  colour_index integer := 0;
  size_index integer;
  stock_count integer;
  new_variant_id uuid;
  image jsonb;
  image_index integer := 0;
  body_copy text := 'These figures are garment measurements in inches, not body measurements. Compare them with your own measurements. If you are between sizes, choose the larger size.';
begin
  insert into public.products (
    slug, name, description, fabric, care, fit_note, category, status,
    size_guide, body_guide, model_measurements, created_at
  ) values (
    p_slug, p_name, p_description, p_fabric, p_care, p_fit_note, p_category, p_status,
    p_size_guide, body_copy, p_model, p_created_at
  ) returning id into new_product_id;

  for colour in select value from jsonb_array_elements(p_colours)
  loop
    size_index := 0;
    foreach size_name in array p_sizes
    loop
      stock_count := coalesce((p_stock->>((colour->>'name') || '|' || size_name))::integer, 4);
      insert into public.product_variants (
        product_id, sku, size_label, colour_name, colour_hex, price_pesewas, sort_order
      ) values (
        new_product_id,
        p_sku_prefix || '-' || upper(replace(colour->>'name', ' ', '')) || '-' || size_name,
        size_name,
        colour->>'name',
        colour->>'hex',
        p_price,
        colour_index * 10 + size_index
      ) returning id into new_variant_id;

      insert into public.variant_stock (variant_id, on_hand) values (new_variant_id, stock_count);
      if stock_count > 0 then
        insert into public.stock_adjustments (variant_id, delta, reason, on_hand_after)
        values (new_variant_id, stock_count, 'Opening stock for the sample collection', stock_count);
      end if;
      size_index := size_index + 1;
    end loop;
    colour_index := colour_index + 1;
  end loop;

  for image in select value from jsonb_array_elements(p_images)
  loop
    insert into public.product_images (product_id, colour_name, storage_path, alt, sort_order)
    values (new_product_id, image->>'colour', image->>'path', image->>'alt', image_index);
    image_index := image_index + 1;
  end loop;
end;
$$;

select public.seed_sample_product(
  'plum-hour-dress',
  'The Plum Hour Dress',
  'A floor-length satin slip with a cowl neckline and narrow straps.',
  'Satin',
  'Dry clean. Cool iron on the reverse.',
  'Close through the body, with the hem at the ankle.',
  'dress',
  'published',
  '[{"size":"XS","bust":32.3,"waist":25.2,"hip":34.6,"length":52},{"size":"S","bust":33.9,"waist":26.8,"hip":36.2,"length":52.4},{"size":"M","bust":36.2,"waist":29.1,"hip":38.6,"length":52.8},{"size":"L","bust":38.6,"waist":31.5,"hip":40.9,"length":53.1}]'::jsonb,
  'The model is 5 ft 9 in, with a 33 in bust, 26 in waist and 36 in hip, and wears size S.',
  89000,
  'PHD',
  '[{"name":"Plum","hex":"#5C2E45"},{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb,
  array['XS','S','M','L'],
  '{"Plum|S":1,"Plum|L":0}'::jsonb,
  '[
    {"colour":"Plum","path":"catalog/plum-hour-dress/plum.jpg","alt":"The Plum Hour Dress in plum, front view"},
    {"colour":"Ivory","path":"catalog/plum-hour-dress/ivory.jpg","alt":"The Plum Hour Dress in ivory, front view"}
  ]'::jsonb,
  timestamptz '2026-10-01 10:00:00+00'
);

select public.seed_sample_product(
  'ivory-column-dress', 'Ivory Column Dress',
  'A sleeveless crepe column with a high neckline and an ankle-length skirt.',
  'Crepe', 'Dry clean.', 'Straight through the hip, with a high neck.',
  'dress', 'published',
  '[{"size":"XS","bust":33.1,"waist":26.8,"hip":36.2,"length":50.4},{"size":"S","bust":34.6,"waist":28.3,"hip":37.8,"length":50.8},{"size":"M","bust":37,"waist":30.7,"hip":40.2,"length":51.2},{"size":"L","bust":39.4,"waist":33.1,"hip":42.5,"length":51.6}]'::jsonb,
  null, 76000, 'ICD', '[{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Ivory","path":"catalog/ivory-column-dress/ivory.jpg","alt":"Ivory Column Dress, front view"}]'::jsonb,
  timestamptz '2026-10-02 10:00:00+00'
);

select public.seed_sample_product(
  'black-slip-dress', 'Black Slip Dress',
  'A bias-cut silk slip. The hem falls at mid calf.',
  'Silk', 'Dry clean.', 'Bias cut and close to the body. Midi length.',
  'dress', 'published',
  '[{"size":"XS","bust":31.5,"waist":25.2,"hip":34.6,"length":44.1},{"size":"S","bust":33.1,"waist":26.8,"hip":36.2,"length":44.5},{"size":"M","bust":35.4,"waist":29.1,"hip":38.6,"length":44.9},{"size":"L","bust":37.8,"waist":31.5,"hip":40.9,"length":45.3}]'::jsonb,
  null, 64000, 'BSD', '[{"name":"Black","hex":"#1C1917"}]'::jsonb, array['XS','S','M','L'], '{"Black|M":0}'::jsonb,
  '[{"colour":"Black","path":"catalog/black-slip-dress/black.jpg","alt":"Black Slip Dress, front view"}]'::jsonb,
  timestamptz '2026-10-03 10:00:00+00'
);

select public.seed_sample_product(
  'rose-day-dress', 'Rose Day Dress',
  'A short-sleeved dress in rose crepe with a gentle A-line skirt.',
  'Crepe', 'Dry clean.', 'Easy through the waist. The hem falls at mid calf.',
  'dress', 'published',
  '[{"size":"XS","bust":34.6,"waist":28.3,"hip":38.6,"length":44.1},{"size":"S","bust":36.2,"waist":29.9,"hip":40.2,"length":44.5},{"size":"M","bust":38.6,"waist":32.3,"hip":42.5,"length":44.9},{"size":"L","bust":40.9,"waist":34.6,"hip":44.9,"length":45.3}]'::jsonb,
  null, 72000, 'RDD', '[{"name":"Rose","hex":"#C9898C"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Rose","path":"catalog/rose-day-dress/rose.jpg","alt":"Rose Day Dress, front view"}]'::jsonb,
  timestamptz '2026-10-04 10:00:00+00'
);

select public.seed_sample_product(
  'espresso-shirt-dress', 'Espresso Shirt Dress',
  'A cotton shirt dress with a pointed collar, covered buttons, and a midi hem.',
  'Cotton', 'Machine wash cold and hang dry.', 'Relaxed through the body. The waist is not fitted.',
  'dress', 'published',
  '[{"size":"XS","bust":36.2,"waist":33.1,"hip":39.4,"length":46.5},{"size":"S","bust":37.8,"waist":34.6,"hip":40.9,"length":46.9},{"size":"M","bust":40.2,"waist":37,"hip":43.3,"length":47.2},{"size":"L","bust":42.5,"waist":39.4,"hip":45.7,"length":47.6}]'::jsonb,
  null, 68000, 'ESD', '[{"name":"Espresso","hex":"#3C2A22"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Espresso","path":"catalog/espresso-shirt-dress/espresso.jpg","alt":"Espresso Shirt Dress, front view"}]'::jsonb,
  timestamptz '2026-10-05 10:00:00+00'
);

select public.seed_sample_product(
  'plum-studio-set', 'Plum Studio Set',
  'A matching knit tank and fluid midi skirt.',
  'Knit', 'Cool hand wash and dry flat.', 'The tank is close. The skirt sits at the natural waist.',
  'co_ord', 'published',
  '[{"size":"XS","bust":31.5,"waist":26,"hip":35.4,"length":37.8},{"size":"S","bust":33.1,"waist":27.6,"hip":37,"length":38.2},{"size":"M","bust":35.4,"waist":29.9,"hip":39.4,"length":38.6},{"size":"L","bust":37.8,"waist":32.3,"hip":41.7,"length":39}]'::jsonb,
  null, 82000, 'PSS', '[{"name":"Plum","hex":"#5C2E45"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Plum","path":"catalog/plum-studio-set/plum.jpg","alt":"Plum Studio Set, front view"}]'::jsonb,
  timestamptz '2026-10-08 10:00:00+00'
);

select public.seed_sample_product(
  'ivory-linen-set', 'Ivory Linen Set',
  'A sleeveless linen shirt and a straight midi skirt in the same cloth.',
  'Linen', 'Cool hand wash and hang dry.', 'The skirt is straight. The shirt is slightly relaxed.',
  'co_ord', 'published',
  '[{"size":"XS","bust":35.4,"waist":26.8,"hip":37,"length":37.8},{"size":"S","bust":37,"waist":28.3,"hip":38.6,"length":38.2},{"size":"M","bust":39.4,"waist":30.7,"hip":40.9,"length":38.6},{"size":"L","bust":41.7,"waist":33.1,"hip":43.3,"length":39}]'::jsonb,
  null, 78000, 'ILS', '[{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Ivory","path":"catalog/ivory-linen-set/ivory.jpg","alt":"Ivory Linen Set, front view"}]'::jsonb,
  timestamptz '2026-10-09 10:00:00+00'
);

select public.seed_sample_product(
  'rose-blouse', 'Rose Blouse',
  'A silk blouse with a soft bow at the neck and a long sleeve.',
  'Silk', 'Dry clean.', 'Gently fitted through the body, with a relaxed sleeve.',
  'top', 'published',
  '[{"size":"XS","bust":35.4,"waist":33.9,"length":24.4},{"size":"S","bust":37,"waist":35.4,"length":24.8},{"size":"M","bust":39.4,"waist":37.8,"length":25.2},{"size":"L","bust":41.7,"waist":40.2,"length":25.6}]'::jsonb,
  null, 42000, 'RBL', '[{"name":"Rose","hex":"#C9898C"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Rose","path":"catalog/rose-blouse/rose.jpg","alt":"Rose Blouse, front view"}]'::jsonb,
  timestamptz '2026-11-12 10:00:00+00'
);

select public.seed_sample_product(
  'espresso-camisole', 'Espresso Camisole',
  'A silk camisole with a straight neckline and narrow straps.',
  'Silk', 'Dry clean.', 'Close to the body. The straps are not adjustable.',
  'top', 'published',
  '[{"size":"XS","bust":30.7,"waist":27.6,"length":18.9},{"size":"S","bust":32.3,"waist":29.1,"length":19.3},{"size":"M","bust":34.6,"waist":31.5,"length":19.7},{"size":"L","bust":37,"waist":33.9,"length":20.1}]'::jsonb,
  null, 38000, 'ECA', '[{"name":"Espresso","hex":"#3C2A22"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Espresso","path":"catalog/espresso-camisole/espresso.jpg","alt":"Espresso Camisole, front view"}]'::jsonb,
  timestamptz '2026-11-10 10:00:00+00'
);

select public.seed_sample_product(
  'ivory-bias-skirt', 'Ivory Bias Skirt',
  'A satin bias midi skirt that sits at the natural waist.',
  'Satin', 'Dry clean. Cool iron on the reverse.', 'Bias cut, natural waist, midi length.',
  'skirt', 'published',
  '[{"size":"XS","waist":26,"hip":35.4,"length":33.1},{"size":"S","waist":27.6,"hip":37,"length":33.5},{"size":"M","waist":29.9,"hip":39.4,"length":33.9},{"size":"L","waist":32.3,"hip":41.7,"length":34.3}]'::jsonb,
  null, 46000, 'IBS', '[{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Ivory","path":"catalog/ivory-bias-skirt/ivory.jpg","alt":"Ivory Bias Skirt, front view"}]'::jsonb,
  timestamptz '2026-11-08 10:00:00+00'
);

select public.seed_sample_product(
  'plum-midi-skirt', 'Plum Midi Skirt',
  'A fluid midi skirt with a soft drape, sitting at the natural waist.',
  'Satin', 'Dry clean.', 'Soft drape. Sits at the natural waist.',
  'skirt', 'published',
  '[{"size":"XS","waist":26,"hip":36.2,"length":33.9},{"size":"S","waist":27.6,"hip":37.8,"length":34.3},{"size":"M","waist":29.9,"hip":40.2,"length":34.6},{"size":"L","waist":32.3,"hip":42.5,"length":35}]'::jsonb,
  null, 51000, 'PMS', '[{"name":"Plum","hex":"#5C2E45"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Plum","path":"catalog/plum-midi-skirt/plum.jpg","alt":"Plum Midi Skirt, front view"}]'::jsonb,
  timestamptz '2026-11-06 10:00:00+00'
);

select public.seed_sample_product(
  'black-crepe-skirt', 'Black Crepe Skirt',
  'A straight crepe midi skirt with a clean column shape.',
  'Crepe', 'Dry clean.', 'Straight column. Sits at the natural waist.',
  'skirt', 'published',
  '[{"size":"XS","waist":26.8,"hip":36.2,"length":33.1},{"size":"S","waist":28.3,"hip":37.8,"length":33.5},{"size":"M","waist":30.7,"hip":40.2,"length":33.9},{"size":"L","waist":33.1,"hip":42.5,"length":34.3}]'::jsonb,
  null, 48000, 'BCS', '[{"name":"Black","hex":"#1C1917"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Black","path":"catalog/black-crepe-skirt/black.jpg","alt":"Black Crepe Skirt, front view"}]'::jsonb,
  timestamptz '2026-10-20 10:00:00+00'
);

select public.seed_sample_product(
  'unfinished-lace-dress', 'Unfinished Lace Dress',
  'A draft listing. Replace this copy and add photographs before publishing.',
  'Lace', 'Dry clean.', 'Placeholder fit note for an unpublished draft.',
  'dress', 'draft',
  '[{"size":"S","bust":33.9,"waist":27.6,"hip":37,"length":47.2},{"size":"M","bust":36.2,"waist":29.9,"hip":39.4,"length":47.6}]'::jsonb,
  null, 96000, 'ULD', '[{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb, array['S','M'], '{}'::jsonb,
  '[]'::jsonb,
  timestamptz '2026-11-20 10:00:00+00'
);

insert into public.collections (slug, name, description, published, is_featured)
values
  (
    'the-plum-hour',
    'The Plum Hour',
    'Evening and day dresses in plum, ivory, black, and rose. The satin slip is the center of the edit.',
    true,
    true
  ),
  (
    'daylight',
    'Daylight',
    'Sets, tops, and skirts cut for warmer days.',
    true,
    false
  );

insert into public.collection_products (collection_id, product_id, sort_order)
select c.id, p.id, t.sort_order
from (
  values
    ('the-plum-hour', 'plum-hour-dress', 1),
    ('the-plum-hour', 'ivory-column-dress', 2),
    ('the-plum-hour', 'black-slip-dress', 3),
    ('the-plum-hour', 'rose-day-dress', 4),
    ('the-plum-hour', 'espresso-shirt-dress', 5),
    ('the-plum-hour', 'plum-studio-set', 6),
    ('the-plum-hour', 'plum-midi-skirt', 7),
    ('daylight', 'plum-studio-set', 1),
    ('daylight', 'ivory-linen-set', 2),
    ('daylight', 'rose-blouse', 3),
    ('daylight', 'espresso-camisole', 4),
    ('daylight', 'ivory-bias-skirt', 5),
    ('daylight', 'plum-midi-skirt', 6),
    ('daylight', 'black-crepe-skirt', 7)
) as t(collection_slug, product_slug, sort_order)
join public.collections c on c.slug = t.collection_slug
join public.products p on p.slug = t.product_slug;

drop function public.seed_sample_product(
  text, text, text, text, text, text, text, text, jsonb, text, integer, text, jsonb, text[], jsonb, jsonb, timestamptz
);
