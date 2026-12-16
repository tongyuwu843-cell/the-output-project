-- The Output Project v1.2. New empty Supabase projects only. Run once instead of migrations 001-003.
begin;

-- 001_room.sql
-- The Output Project. Apply once to a fresh Supabase project.

create schema if not exists output_private;
revoke all on schema output_private from public;
grant usage on schema output_private to authenticated;

create table public.rooms (
 id uuid primary key default gen_random_uuid(),
 room_code text unique default left(replace(gen_random_uuid()::text,'-',''),16),
 created_at timestamptz not null default now()
);
create table public.profiles (
 user_id uuid primary key references auth.users on delete cascade,
 room_id uuid not null references public.rooms on delete cascade,
 member text not null check(member in ('jerry','jonus')),
 ml_per_rep numeric(4,1) not null default 3.5 check(ml_per_rep in (2.5,3.5,5,7.5)),
 unique(room_id,member), unique(room_id,user_id)
);
-- Each row is one atomic addition, including quick pours and steps-only records.
create table public.daily_logs (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null, user_id uuid not null,
 occurred_at timestamptz not null default now() check(isfinite(occurred_at) and occurred_at<=now()+interval '1 minute'),
 log_day date generated always as ((occurred_at at time zone 'Asia/Hong_Kong')::date) stored,
 steps integer not null default 0 check(steps between 0 and 1000000),
 reps integer not null default 0 check(reps between 0 and 10000),
 minutes integer not null default 0 check(minutes between 0 and 1440),
 gym integer not null default 0 check(gym between 0 and 1440),
 tags text[] not null default '{}' check(cardinality(tags)<=20 and coalesce(array_ndims(tags),1)=1 and array_position(tags,null) is null and length(array_to_string(tags,''))<=640),
 revision int not null default 1,
 check(steps+reps+gym>0 and (reps>0 or (minutes=0 and cardinality(tags)=0))),
 foreign key(room_id,user_id) references public.profiles(room_id,user_id) on delete cascade
);
create index logs_by_day on public.daily_logs(room_id,user_id,log_day);
create view public.daily_totals with (security_invoker=true) as
 select l.room_id,l.user_id,l.log_day,sum(steps) steps,sum(reps) squeeze_count,sum(minutes) duration_mins,
 sum(gym) gym_mins,sum(reps*p.ml_per_rep) milk_volume_ml
 from public.daily_logs l join public.profiles p using(room_id,user_id)
 group by l.room_id,l.user_id,l.log_day;

create table public.activity_feed (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null, room_id uuid not null,
 kind text not null check(kind in ('ping','reminder','changed')),
 created_at timestamptz not null default now(),
 reminder_day date,
 unique(user_id,reminder_day),
 foreign key(room_id,user_id) references public.profiles(room_id,user_id) on delete cascade
);
create index activity_by_room on public.activity_feed(room_id,created_at desc);
create table public.push_subscriptions (
 endpoint text primary key check(length(endpoint)<2048 and endpoint like 'https://%'),
 user_id uuid not null references public.profiles on delete cascade,
 keys jsonb not null check(keys ?& array['p256dh','auth'] and length(keys::text)<1024)
);
create table public.push_queue(
 id uuid primary key default gen_random_uuid(),
 reminder_id uuid not null references public.activity_feed on delete cascade,
 endpoint text not null references public.push_subscriptions on delete cascade,
 user_id uuid not null references public.profiles on delete cascade,
 delivery_day date not null,
 attempts int not null default 0,
 next_try timestamptz not null default now(),
 unique(reminder_id,endpoint)
);

create function output_private.my_room() returns uuid
 language sql stable security definer set search_path='' as $$
 select room_id from public.profiles where user_id=auth.uid()
$$;
revoke all on function output_private.my_room() from public;
grant execute on function output_private.my_room() to authenticated;

create function public.pair_room(invitation text, chosen text)
 returns void language plpgsql security definer set search_path='' as $$
declare rid uuid; person text; uid uuid:=auth.uid();
begin
 if uid is null or exists(select from public.profiles where user_id=uid) then
  raise exception 'Sign in with an unpaired account.'; end if;
 if invitation is null then
  insert into public.rooms default values returning id into rid;
  person:=chosen;
 else
  select id into rid from public.rooms where room_code=lower(trim(invitation)) for update;
  if not found then raise exception 'Invalid or expired room code.'; end if;
  select case when member='jerry' then 'jonus' else 'jerry' end into strict person from public.profiles where room_id=rid;
  update public.rooms set room_code=null where id=rid;
 end if;
 insert into public.profiles(user_id,room_id,member) values(uid,rid,person);
end $$;
revoke all on function public.pair_room(text,text) from public,anon;
grant execute on function public.pair_room(text,text) to authenticated;

create function output_private.log_change() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then new.revision:=old.revision+1;return new;end if;
 if exists(select from public.profiles where user_id=old.user_id) then
  insert into public.activity_feed(user_id,room_id,kind) values(old.user_id,old.room_id,'changed');
 end if;
 return old;
end $$;
create trigger track_revision before update on public.daily_logs for each row execute function output_private.log_change();
create trigger track_delete after delete on public.daily_logs for each row execute function output_private.log_change();

alter table public.rooms enable row level security;
alter table public.profiles enable row level security;
alter table public.daily_logs enable row level security;
alter table public.activity_feed enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.push_queue enable row level security;
revoke all on public.rooms,public.profiles,public.daily_logs,public.daily_totals,public.activity_feed,public.push_subscriptions,public.push_queue from public,anon,authenticated;
grant select on public.rooms,public.profiles,public.daily_logs,public.daily_totals,public.activity_feed to authenticated;
grant update(ml_per_rep) on public.profiles to authenticated;
grant insert(id,room_id,user_id,occurred_at,steps,reps,minutes,gym,tags),update(occurred_at,steps,reps,minutes,gym,tags),delete on public.daily_logs to authenticated;
grant insert(room_id,user_id,kind) on public.activity_feed to authenticated;
grant select,insert,update,delete on public.push_subscriptions to authenticated;
grant all on public.push_queue,public.push_subscriptions,public.daily_logs,public.activity_feed,public.profiles to service_role;
create policy room_read on public.rooms for select to authenticated using(id=(select output_private.my_room()));
create policy people_read on public.profiles for select to authenticated using(room_id=(select output_private.my_room()));
create policy own_rate on public.profiles for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy logs_read on public.daily_logs for select to authenticated using(room_id=(select output_private.my_room()));
create policy logs_new on public.daily_logs for insert to authenticated with check(user_id=(select auth.uid()) and room_id=(select output_private.my_room()));
create policy logs_change on public.daily_logs for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and room_id=(select output_private.my_room()));
create policy logs_remove on public.daily_logs for delete to authenticated using(user_id=(select auth.uid()));
create policy room_feed on public.activity_feed for select to authenticated using(room_id=(select output_private.my_room()));
create policy own_ping on public.activity_feed for insert to authenticated with check(user_id=(select auth.uid()) and room_id=(select output_private.my_room()) and kind='ping');
create policy own_device on public.push_subscriptions for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

-- Capture the check-in once per person and HKT day. A later session cancels undelivered jobs.
create function output_private.check_reminders() returns void language plpgsql security definer set search_path='' as $$
declare local_time timestamp:=now() at time zone 'Asia/Hong_Kong';
begin
 delete from public.push_queue q where q.delivery_day<>local_time::date or exists
 (select from public.daily_logs l where l.user_id=q.user_id and l.log_day=q.delivery_day and l.reps>0);
 if local_time::time<time '16:00' then return;end if;
 with missing as (
  insert into public.activity_feed(user_id,room_id,kind,reminder_day)
  select p.user_id,p.room_id,'reminder',local_time::date from public.profiles p
  where not exists(select from public.daily_logs l where l.room_id=p.room_id and l.user_id=p.user_id and l.log_day=local_time::date and l.reps>0)
  on conflict(user_id,reminder_day) do nothing returning id,user_id,reminder_day
 )
 insert into public.push_queue(reminder_id,user_id,endpoint,delivery_day)
 select m.id,m.user_id,d.endpoint,m.reminder_day from missing m join public.push_subscriptions d using(user_id);
end $$;
revoke all on function output_private.check_reminders() from public,anon,authenticated;
create function public.claim_reminders() returns table(job_id uuid, endpoint text, keys jsonb, day date)
 language sql set search_path='' as $$
 with jobs as (
  select q.id from public.push_queue q
  where q.attempts<5 and q.next_try<=now() and q.delivery_day=(now() at time zone 'Asia/Hong_Kong')::date
  and not exists(select from public.daily_logs l where l.user_id=q.user_id and l.log_day=q.delivery_day and l.reps>0)
  order by q.next_try limit 20 for update skip locked
 ), claimed as (
  update public.push_queue q set attempts=attempts+1,next_try=now()+interval '3 minutes'
  from jobs where q.id=jobs.id returning q.*
 )
 select c.id,c.endpoint,s.keys,c.delivery_day from claimed c join public.push_subscriptions s using(user_id,endpoint)
$$;
revoke all on function public.claim_reminders() from public,anon,authenticated;
grant execute on function public.claim_reminders() to service_role;
alter publication supabase_realtime add table public.profiles,public.daily_logs,public.activity_feed;


-- 002_daily_steps.sql
-- Preserve daily sums from v1, separating the total from activity entries.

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


-- 003_profile_names.sql
-- Immutable member keys keep the original logs and colors. Names are per-account.

alter table public.profiles add column display_name text
  check(display_name=btrim(display_name) and char_length(display_name) between 1 and 20 and display_name !~ '[[:cntrl:]]');
create unique index room_display_names on public.profiles(room_id,lower(display_name));
grant update(display_name) on public.profiles to authenticated;
alter policy own_rate on public.profiles rename to own_profile;

-- Assign the room creator the first color. Joining always takes the remaining color.
revoke execute on function public.pair_room(text,text) from authenticated;
create function public.pair_named_room(invitation text,profile_name text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if profile_name is null or length(btrim(profile_name))=0 then
   raise exception 'Enter your display name.';
 end if;
 perform public.pair_room(invitation,'jerry');
 update public.profiles set display_name=btrim(profile_name) where user_id=auth.uid();
end $$;
revoke all on function public.pair_named_room(text,text) from public,anon;
grant execute on function public.pair_named_room(text,text) to authenticated;

commit;
