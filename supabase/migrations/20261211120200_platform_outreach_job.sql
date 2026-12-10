-- Sends queued outreach every 15 minutes through the signed job route. The route itself obeys
-- the pause switch, per-channel auto-send switches, daily caps and quiet hours (Lagos time).
-- Created INACTIVE like the other platform jobs; switch on at cutover:
--   select cron.alter_job(jobid, active := true) from cron.job where jobname like 'therizo-platform-%';
do $$
begin
  perform cron.schedule('therizo-platform-outreach-send', '*/15 * * * *', $c$select public.invoke_site_job('outreach-send')$c$);
  perform cron.alter_job((select jobid from cron.job where jobname = 'therizo-platform-outreach-send'), active := false);
end $$;
