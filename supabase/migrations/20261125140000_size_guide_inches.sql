-- Store garment measurements in inches. Existing charts were centimetres.

update public.products
set size_guide = (
  select coalesce(jsonb_agg(converted order by ordinality), '[]'::jsonb)
  from jsonb_array_elements(size_guide) with ordinality as rows(elem, ordinality)
  cross join lateral (
    select jsonb_object_agg(
      entry.key,
      case
        when jsonb_typeof(entry.value) = 'number'
          then to_jsonb(round((entry.value::text)::numeric / 2.54, 1))
        else entry.value
      end
    ) as converted
    from jsonb_each(rows.elem) as entry
  ) as measured
)
where jsonb_typeof(size_guide) = 'array'
  and jsonb_array_length(size_guide) > 0;

update public.collections
set description = 'Evening and day dresses in plum, ivory, black, and rose. The satin slip is the center of the edit.'
where slug = 'the-plum-hour'
  and description like '%centre of the edit%';

update public.collections
set description = 'Sets, tops, and skirts cut for warmer days.'
where slug = 'daylight'
  and description like '%Co-ords%';
