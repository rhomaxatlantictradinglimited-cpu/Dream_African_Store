-- Local sample collection only. `supabase db reset` applies this file.
-- Product names, prices, and photography are fictional and meant to be replaced.

update public.store_settings
set
  pickup_enabled = true,
  pickup_name = 'Studio pickup',
  pickup_address = 'East Legon, Accra',
  pickup_hours = 'Tuesday to Saturday, 10:00–18:00',
  pickup_instructions = 'Sample pickup details for local development. Replace this before opening the store.'
where id = 1;

insert into public.delivery_zones (id, name, fee_pesewas, is_active, sort_order)
values
  ('d0000000-0000-4000-8000-000000000001', 'Accra', 3500, true, 1),
  ('d0000000-0000-4000-8000-000000000002', 'Tema', 4500, true, 2),
  ('d0000000-0000-4000-8000-000000000003', 'Kumasi', 8000, true, 3);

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
  body_copy text := 'These figures are garment measurements in centimetres, not body measurements. Compare them with your own measurements. If you are between sizes, choose the larger size.';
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
  '[{"size":"XS","bust":82,"waist":64,"hip":88,"length":132},{"size":"S","bust":86,"waist":68,"hip":92,"length":133},{"size":"M","bust":92,"waist":74,"hip":98,"length":134},{"size":"L","bust":98,"waist":80,"hip":104,"length":135}]'::jsonb,
  'The model is 175 cm, with an 84 cm bust, 66 cm waist and 92 cm hip, and wears size S.',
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
  '[{"size":"XS","bust":84,"waist":68,"hip":92,"length":128},{"size":"S","bust":88,"waist":72,"hip":96,"length":129},{"size":"M","bust":94,"waist":78,"hip":102,"length":130},{"size":"L","bust":100,"waist":84,"hip":108,"length":131}]'::jsonb,
  null, 76000, 'ICD', '[{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Ivory","path":"catalog/ivory-column-dress/ivory.jpg","alt":"Ivory Column Dress, front view"}]'::jsonb,
  timestamptz '2026-10-02 10:00:00+00'
);

select public.seed_sample_product(
  'black-slip-dress', 'Black Slip Dress',
  'A bias-cut silk slip. The hem falls at mid calf.',
  'Silk', 'Dry clean.', 'Bias cut and close to the body. Midi length.',
  'dress', 'published',
  '[{"size":"XS","bust":80,"waist":64,"hip":88,"length":112},{"size":"S","bust":84,"waist":68,"hip":92,"length":113},{"size":"M","bust":90,"waist":74,"hip":98,"length":114},{"size":"L","bust":96,"waist":80,"hip":104,"length":115}]'::jsonb,
  null, 64000, 'BSD', '[{"name":"Black","hex":"#1C1917"}]'::jsonb, array['XS','S','M','L'], '{"Black|M":0}'::jsonb,
  '[{"colour":"Black","path":"catalog/black-slip-dress/black.jpg","alt":"Black Slip Dress, front view"}]'::jsonb,
  timestamptz '2026-10-03 10:00:00+00'
);

select public.seed_sample_product(
  'rose-day-dress', 'Rose Day Dress',
  'A short-sleeved dress in rose crepe with a gentle A-line skirt.',
  'Crepe', 'Dry clean.', 'Easy through the waist. The hem falls at mid calf.',
  'dress', 'published',
  '[{"size":"XS","bust":88,"waist":72,"hip":98,"length":112},{"size":"S","bust":92,"waist":76,"hip":102,"length":113},{"size":"M","bust":98,"waist":82,"hip":108,"length":114},{"size":"L","bust":104,"waist":88,"hip":114,"length":115}]'::jsonb,
  null, 72000, 'RDD', '[{"name":"Rose","hex":"#C9898C"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Rose","path":"catalog/rose-day-dress/rose.jpg","alt":"Rose Day Dress, front view"}]'::jsonb,
  timestamptz '2026-10-04 10:00:00+00'
);

select public.seed_sample_product(
  'espresso-shirt-dress', 'Espresso Shirt Dress',
  'A cotton shirt dress with a pointed collar, covered buttons, and a midi hem.',
  'Cotton', 'Machine wash cold and hang dry.', 'Relaxed through the body. The waist is not fitted.',
  'dress', 'published',
  '[{"size":"XS","bust":92,"waist":84,"hip":100,"length":118},{"size":"S","bust":96,"waist":88,"hip":104,"length":119},{"size":"M","bust":102,"waist":94,"hip":110,"length":120},{"size":"L","bust":108,"waist":100,"hip":116,"length":121}]'::jsonb,
  null, 68000, 'ESD', '[{"name":"Espresso","hex":"#3C2A22"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Espresso","path":"catalog/espresso-shirt-dress/espresso.jpg","alt":"Espresso Shirt Dress, front view"}]'::jsonb,
  timestamptz '2026-10-05 10:00:00+00'
);

select public.seed_sample_product(
  'plum-studio-set', 'Plum Studio Set',
  'A matching knit tank and fluid midi skirt.',
  'Knit', 'Cool hand wash and dry flat.', 'The tank is close. The skirt sits at the natural waist.',
  'co_ord', 'published',
  '[{"size":"XS","bust":80,"waist":66,"hip":90,"length":96},{"size":"S","bust":84,"waist":70,"hip":94,"length":97},{"size":"M","bust":90,"waist":76,"hip":100,"length":98},{"size":"L","bust":96,"waist":82,"hip":106,"length":99}]'::jsonb,
  null, 82000, 'PSS', '[{"name":"Plum","hex":"#5C2E45"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Plum","path":"catalog/plum-studio-set/plum.jpg","alt":"Plum Studio Set, front view"}]'::jsonb,
  timestamptz '2026-10-08 10:00:00+00'
);

select public.seed_sample_product(
  'ivory-linen-set', 'Ivory Linen Set',
  'A sleeveless linen shirt and a straight midi skirt in the same cloth.',
  'Linen', 'Cool hand wash and hang dry.', 'The skirt is straight. The shirt is slightly relaxed.',
  'co_ord', 'published',
  '[{"size":"XS","bust":90,"waist":68,"hip":94,"length":96},{"size":"S","bust":94,"waist":72,"hip":98,"length":97},{"size":"M","bust":100,"waist":78,"hip":104,"length":98},{"size":"L","bust":106,"waist":84,"hip":110,"length":99}]'::jsonb,
  null, 78000, 'ILS', '[{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Ivory","path":"catalog/ivory-linen-set/ivory.jpg","alt":"Ivory Linen Set, front view"}]'::jsonb,
  timestamptz '2026-10-09 10:00:00+00'
);

select public.seed_sample_product(
  'rose-blouse', 'Rose Blouse',
  'A silk blouse with a soft bow at the neck and a long sleeve.',
  'Silk', 'Dry clean.', 'Gently fitted through the body, with a relaxed sleeve.',
  'top', 'published',
  '[{"size":"XS","bust":90,"waist":86,"length":62},{"size":"S","bust":94,"waist":90,"length":63},{"size":"M","bust":100,"waist":96,"length":64},{"size":"L","bust":106,"waist":102,"length":65}]'::jsonb,
  null, 42000, 'RBL', '[{"name":"Rose","hex":"#C9898C"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Rose","path":"catalog/rose-blouse/rose.jpg","alt":"Rose Blouse, front view"}]'::jsonb,
  timestamptz '2026-11-12 10:00:00+00'
);

select public.seed_sample_product(
  'espresso-camisole', 'Espresso Camisole',
  'A silk camisole with a straight neckline and narrow straps.',
  'Silk', 'Dry clean.', 'Close to the body. The straps are not adjustable.',
  'top', 'published',
  '[{"size":"XS","bust":78,"waist":70,"length":48},{"size":"S","bust":82,"waist":74,"length":49},{"size":"M","bust":88,"waist":80,"length":50},{"size":"L","bust":94,"waist":86,"length":51}]'::jsonb,
  null, 38000, 'ECA', '[{"name":"Espresso","hex":"#3C2A22"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Espresso","path":"catalog/espresso-camisole/espresso.jpg","alt":"Espresso Camisole, front view"}]'::jsonb,
  timestamptz '2026-11-10 10:00:00+00'
);

select public.seed_sample_product(
  'ivory-bias-skirt', 'Ivory Bias Skirt',
  'A satin bias midi skirt that sits at the natural waist.',
  'Satin', 'Dry clean. Cool iron on the reverse.', 'Bias cut, natural waist, midi length.',
  'skirt', 'published',
  '[{"size":"XS","waist":66,"hip":90,"length":84},{"size":"S","waist":70,"hip":94,"length":85},{"size":"M","waist":76,"hip":100,"length":86},{"size":"L","waist":82,"hip":106,"length":87}]'::jsonb,
  null, 46000, 'IBS', '[{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Ivory","path":"catalog/ivory-bias-skirt/ivory.jpg","alt":"Ivory Bias Skirt, front view"}]'::jsonb,
  timestamptz '2026-11-08 10:00:00+00'
);

select public.seed_sample_product(
  'plum-midi-skirt', 'Plum Midi Skirt',
  'A fluid midi skirt with a soft drape, sitting at the natural waist.',
  'Satin', 'Dry clean.', 'Soft drape. Sits at the natural waist.',
  'skirt', 'published',
  '[{"size":"XS","waist":66,"hip":92,"length":86},{"size":"S","waist":70,"hip":96,"length":87},{"size":"M","waist":76,"hip":102,"length":88},{"size":"L","waist":82,"hip":108,"length":89}]'::jsonb,
  null, 51000, 'PMS', '[{"name":"Plum","hex":"#5C2E45"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Plum","path":"catalog/plum-midi-skirt/plum.jpg","alt":"Plum Midi Skirt, front view"}]'::jsonb,
  timestamptz '2026-11-06 10:00:00+00'
);

select public.seed_sample_product(
  'black-crepe-skirt', 'Black Crepe Skirt',
  'A straight crepe midi skirt with a clean column shape.',
  'Crepe', 'Dry clean.', 'Straight column. Sits at the natural waist.',
  'skirt', 'published',
  '[{"size":"XS","waist":68,"hip":92,"length":84},{"size":"S","waist":72,"hip":96,"length":85},{"size":"M","waist":78,"hip":102,"length":86},{"size":"L","waist":84,"hip":108,"length":87}]'::jsonb,
  null, 48000, 'BCS', '[{"name":"Black","hex":"#1C1917"}]'::jsonb, array['XS','S','M','L'], '{}'::jsonb,
  '[{"colour":"Black","path":"catalog/black-crepe-skirt/black.jpg","alt":"Black Crepe Skirt, front view"}]'::jsonb,
  timestamptz '2026-10-20 10:00:00+00'
);

select public.seed_sample_product(
  'unfinished-lace-dress', 'Unfinished Lace Dress',
  'A draft listing. Replace this copy and add photographs before publishing.',
  'Lace', 'Dry clean.', 'Placeholder fit note for an unpublished draft.',
  'dress', 'draft',
  '[{"size":"S","bust":86,"waist":70,"hip":94,"length":120},{"size":"M","bust":92,"waist":76,"hip":100,"length":121}]'::jsonb,
  null, 96000, 'ULD', '[{"name":"Ivory","hex":"#F3E6D4"}]'::jsonb, array['S','M'], '{}'::jsonb,
  '[]'::jsonb,
  timestamptz '2026-11-20 10:00:00+00'
);

insert into public.collections (slug, name, description, published, is_featured)
values
  (
    'the-plum-hour',
    'The Plum Hour',
    'Evening and day dresses in plum, ivory, black, and rose. The satin slip is the centre of the edit.',
    true,
    true
  ),
  (
    'daylight',
    'Daylight',
    'Co-ords, tops, and skirts cut for warmer days.',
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
