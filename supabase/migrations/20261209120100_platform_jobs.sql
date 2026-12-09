-- Scheduled jobs for the new platform: pg_cron calls signed Next.js job routes.
-- Needs two more Vault secrets (created outside git, per project):
--   select vault.create_secret('https://therizoproperties.com', 'site_url');
--   select vault.create_secret('<same value as JOBS_SECRET on Vercel>', 'jobs_secret');
-- Created INACTIVE; switch on at cutover:
--   select cron.alter_job(jobid, active := true) from cron.job where jobname like 'therizo-platform-%';

create or replace function public.invoke_site_job(job text)
returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'site_url') || '/api/jobs/' || job,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-jobs-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'jobs_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$;
revoke all on function public.invoke_site_job(text) from public, anon, authenticated;

do $$
begin
  -- 06:00 Lagos time (05:00 UTC): expire listings and send 7-day / 1-day reminders.
  perform cron.schedule('therizo-platform-expire-listings', '0 5 * * *', $c$select public.invoke_site_job('expire-listings')$c$);
  perform cron.alter_job((select jobid from cron.job where jobname = 'therizo-platform-expire-listings'), active := false);
end $$;
