-- Preserve daily sums from v1, separating the total from activity entries.
begin;
alter table public.daily_logs add column is_steps boolean not null default false;
alter table public.daily_logs drop constraint daily_logs_check;
alter table public.daily_logs add constraint separate_steps check (
  (is_steps and reps=0 and minutes=0 and gym=0 and cardinality(tags)=0)
  or (not is_steps and steps=0 and (reps>0 or (gym>0 and minutes=0 and cardinality(tags)=0)))
) not valid;
create unique index one_step_total on public.daily_logs(user_id,log_day) where is_steps;
insert into public.daily_logs(room_id,user_id,occurred_at,steps,is_steps)
 select room_id,user_id,max(occurred_at),sum(steps),true from public.daily_logs
 where steps>0 group by room_id,user_id,log_day;
delete from public.daily_logs where not is_steps and reps=0 and gym=0;
update public.daily_logs set steps=0 where not is_steps and steps>0;
alter table public.daily_logs validate constraint separate_steps;
grant insert(is_steps),update(is_steps) on public.daily_logs to authenticated;
revoke update(ml_per_rep) on public.profiles from authenticated;
commit;
