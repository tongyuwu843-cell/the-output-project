-- Immutable member keys keep the original logs and colors. Names are per-account.
begin;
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
