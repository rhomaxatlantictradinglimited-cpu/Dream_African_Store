-- Release expired holds every minute when pg_cron is available.
-- Checkout and payment confirmation also release expired holds, and
-- POST /api/cron/release-reservations does the same with CRON_SECRET.

do $$
begin
  create extension if not exists pg_cron with schema pg_catalog;
  perform cron.unschedule('release-expired-reservations');
exception
  when undefined_table or undefined_function or invalid_schema_name then
    null;
  when others then
    if sqlerrm ilike '%could not find valid entry%' or sqlerrm ilike '%not found%' then
      null;
    else
      raise notice 'pg_cron unschedule skipped: %', sqlerrm;
    end if;
end $$;

do $$
begin
  perform cron.schedule(
    'release-expired-reservations',
    '* * * * *',
    $job$select public.release_expired_reservations();$job$
  );
exception
  when undefined_function or invalid_schema_name then
    raise notice 'pg_cron is not available. Expired reservations release at checkout, payment, and /api/cron/release-reservations.';
  when others then
    raise notice 'pg_cron schedule skipped: %', sqlerrm;
end $$;
