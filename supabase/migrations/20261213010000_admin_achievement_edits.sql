-- Admin page: mods create, edit, hide and delete achievements, take unlocks away, and approve
-- missing automatic unlocks. The hourly scrape keeps awarding automatic achievements itself.
--
-- Mod changes must stick:
--   * an achievement edited on the site (edited_at set) is no longer overwritten by sync:legacy;
--   * a deleted achievement leaves a tombstone, so sync:legacy doesn't copy it back;
--   * an unlock a mod took away is remembered, so neither the scrape nor sync:legacy gives it
--     back, until a mod awards it again.

alter table public.achievements
	add column if not exists edited_at timestamptz,
	add column if not exists edited_by text;

create table if not exists public.achievement_removals (
	key text primary key,
	removed_at timestamptz not null default now(),
	removed_by text
);

create table if not exists public.driver_achievement_revocations (
	driver_guid text not null,
	achievement_key text not null references public.achievements (key) on update cascade on delete cascade,
	revoked_at timestamptz not null default now(),
	revoked_by text,
	primary key (driver_guid, achievement_key)
);

-- Automatic achievements drivers have reached but don't have (and weren't taken away by a mod),
-- with the counted value (races, wins … or safety 1 = C … 4 = S).
create or replace function public.achievement_candidates()
returns table (driver_guid text, achievement_key text, value bigint)
language sql
stable
security definer
set search_path = ''
as $$
	with variety as (
		-- different tracks (circuits, any layout) and cars raced
		select r.driver_guid, count(distinct s.track_name) as tracks, count(distinct r.car_model) as cars
		from public.results r
		join public.sessions s on s.id = r.session_id and s.duplicate_of is null and s.type = 'RACE'
		where r.driver_guid is not null and r.driver_guid <> ''
		group by r.driver_guid
	),
	stats as (
		select
			ds.guid as driver_guid,
			ds.races,
			ds.wins,
			ds.podiums,
			ds.clean_laps,
			coalesce(v.tracks, 0) as tracks,
			coalesce(v.cars, 0) as cars,
			case dr.safety_rating when 'S' then 4 when 'A' then 3 when 'B' then 2 when 'C' then 1 else 0 end as safety
		from public.driver_stats ds
		left join variety v on v.driver_guid = ds.guid
		left join public.driver_ratings dr on dr.driver_guid = ds.guid
		where ds.races > 0 or dr.driver_guid is not null
	),
	counted as (
		select s.driver_guid, a.key, a.threshold,
			case a.rule
				when 'races' then s.races
				when 'wins' then s.wins
				when 'podiums' then s.podiums
				when 'clean_laps' then s.clean_laps
				when 'tracks' then s.tracks
				when 'cars' then s.cars
				when 'safety' then s.safety
			end::bigint as value
		from stats s
		join public.achievements a on a.rule is not null
	)
	select c.driver_guid, c.key, c.value
	from counted c
	where c.value >= c.threshold
		and not exists (
			select 1 from public.driver_achievements da
			where da.driver_guid = c.driver_guid and da.achievement_key = c.key
		)
		and not exists (
			select 1 from public.driver_achievement_revocations rv
			where rv.driver_guid = c.driver_guid and rv.achievement_key = c.key
		);
$$;

-- The scrape's automatic awarding, now from achievement_candidates (respects take-aways).
create or replace function public.award_achievements()
returns table (driver_guid text, achievement_key text)
language sql
security definer
set search_path = ''
as $$
	insert into public.driver_achievements (driver_guid, achievement_key, source)
	select c.driver_guid, c.achievement_key, 'auto' from public.achievement_candidates() c
	on conflict do nothing
	returning driver_achievements.driver_guid, driver_achievements.achievement_key;
$$;

-- Awards achievements (one or many pairs) and forgets earlier take-aways of them.
-- source 'auto' for approved automatic unlocks, 'admin' for ones given by hand.
create or replace function public.admin_award_achievements(
	p_guids text[], p_keys text[], p_source text, p_by text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	n integer;
begin
	if p_source not in ('auto', 'admin') then
		raise exception 'source must be auto or admin' using errcode = 'check_violation';
	end if;
	if cardinality(p_guids) <> cardinality(p_keys) then
		raise exception 'p_guids and p_keys differ in length';
	end if;

	delete from public.driver_achievement_revocations rv
	using unnest(p_guids, p_keys) as t(g, k)
	where rv.driver_guid = t.g and rv.achievement_key = t.k;

	insert into public.driver_achievements (driver_guid, achievement_key, source, awarded_by)
	select distinct t.g, t.k, p_source, p_by
	from unnest(p_guids, p_keys) as t(g, k)
	on conflict do nothing;
	get diagnostics n = row_count;
	return n;
end;
$$;

-- Takes an unlock away (any source), unpins it, and remembers it so it isn't given back.
create or replace function public.admin_revoke_achievement(p_guid text, p_key text, p_by text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
	n integer;
begin
	update public.driver_settings
	set pinned_achievements = array_remove(pinned_achievements, p_key)
	where steam_guid = p_guid and p_key = any (pinned_achievements);

	delete from public.driver_achievements
	where driver_guid = p_guid and achievement_key = p_key;
	get diagnostics n = row_count;
	if n = 0 then
		return false;
	end if;

	insert into public.driver_achievement_revocations (driver_guid, achievement_key, revoked_by)
	values (p_guid, p_key, p_by)
	on conflict (driver_guid, achievement_key)
		do update set revoked_at = now(), revoked_by = excluded.revoked_by;
	return true;
end;
$$;

-- Deletes an achievement with all its unlocks, unpins it everywhere, and leaves a tombstone.
create or replace function public.admin_delete_achievement(p_key text, p_by text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
	update public.driver_settings
	set pinned_achievements = array_remove(pinned_achievements, p_key)
	where p_key = any (pinned_achievements);

	delete from public.achievements where key = p_key;
	if not found then
		return false;
	end if;

	insert into public.achievement_removals (key, removed_by)
	values (p_key, p_by)
	on conflict (key) do update set removed_at = now(), removed_by = excluded.removed_by;
	return true;
end;
$$;

-- Access: the new tables are read and written only by the site's service role and scripts.
alter table public.achievement_removals enable row level security;
alter table public.driver_achievement_revocations enable row level security;
revoke all on public.achievement_removals, public.driver_achievement_revocations
	from anon, authenticated;
grant all on public.achievement_removals, public.driver_achievement_revocations to service_role;

revoke execute on function public.achievement_candidates() from public, anon, authenticated;
revoke execute on function public.admin_award_achievements(text[], text[], text, text)
	from public, anon, authenticated;
revoke execute on function public.admin_revoke_achievement(text, text, text)
	from public, anon, authenticated;
revoke execute on function public.admin_delete_achievement(text, text)
	from public, anon, authenticated;
grant execute on function
	public.achievement_candidates(),
	public.award_achievements(),
	public.admin_award_achievements(text[], text[], text, text),
	public.admin_revoke_achievement(text, text, text),
	public.admin_delete_achievement(text, text)
	to service_role;
