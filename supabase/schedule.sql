-- After 001_room.sql, create project_url and output_cron_token in Supabase Vault.
-- project_url is https://YOUR_PROJECT_REF.supabase.co (no trailing slash).
-- output_cron_token must match the Edge Function secret OUTPUT_CRON_TOKEN.
create extension if not exists pg_cron;
create extension if not exists pg_net;
create or replace function output_private.tick() returns void language plpgsql security definer set search_path='' as $$
declare base text; token text;
begin
 perform output_private.check_reminders();
 if exists(select from public.push_queue where attempts<5 and next_try<=now()) then
  select decrypted_secret into base from vault.decrypted_secrets where name='project_url';
  select decrypted_secret into token from vault.decrypted_secrets where name='output_cron_token';
  if base is not null and token is not null then
   perform net.http_post(url:=base||'/functions/v1/daily-reminders',
    headers:=jsonb_build_object('Content-Type','application/json','x-output-token',token),
    body:='{}'::jsonb, timeout_milliseconds:=30000);
  end if;
 end if;
end $$;
revoke all on function output_private.tick() from public,anon,authenticated;
select cron.schedule('output-project-every-minute','* * * * *','select output_private.tick()');

