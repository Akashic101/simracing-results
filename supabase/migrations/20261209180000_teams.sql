-- Teams. The team a driver raced for is stored per session in session_cars.driver_team;
-- drivers switch teams and sometimes race for two teams in parallel, so teams are always
-- read per session and summarised here.

-- Normalised team name: case and spacing don't matter, placeholders mean "no team".
create or replace function public.team_key(team text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
	select case
		when k is null then null
		when k in ('privateer', 'private', 'independent', 'none', 'no team', 'no', 'n/a', 'na', 'tba', 'tbd', '-', '--', '.', '?') then null
		else k
	end
	from (select nullif(lower(regexp_replace(btrim(team), '\s+', ' ', 'g')), '') as k) x;
$$;

create index session_cars_team_idx on public.session_cars (public.team_key(driver_team))
	where public.team_key(driver_team) is not null;
create index session_cars_driver_idx on public.session_cars (driver_guid);

-- One row per driver entry that has a team, with the driver's result in that session.
create view public.team_entries with (security_invoker = true) as
select
	public.team_key(sc.driver_team) as team_key,
	btrim(regexp_replace(sc.driver_team, '\s+', ' ', 'g')) as team,
	sc.session_id,
	sc.driver_guid,
	sc.driver_name,
	sc.model as car_model,
	s.server_id,
	s.file_name,
	s.type,
	s.variant,
	s.date,
	s.track_name,
	s.track_config,
	s.event_name,
	s.driver_count,
	r.position,
	r.best_lap_ms,
	r.num_laps,
	r.disqualified
from public.session_cars sc
join public.sessions s on s.id = sc.session_id and s.duplicate_of is null
left join lateral (
	select r.position, r.best_lap_ms, r.num_laps, r.disqualified
	from public.results r
	where r.session_id = sc.session_id and r.driver_guid = sc.driver_guid
	order by r.position
	limit 1
) r on true
where sc.driver_guid is not null and public.team_key(sc.driver_team) is not null;

-- Each driver's teams over time.
create materialized view public.driver_team_history as
select
	e.driver_guid,
	e.team_key,
	mode() within group (order by e.team) as team,
	count(distinct e.session_id) as sessions,
	count(distinct e.session_id) filter (where e.type = 'RACE') as races,
	min(e.date) as first_date,
	max(e.date) as last_date,
	array_agg(distinct e.server_id) as server_ids
from public.team_entries e
group by e.driver_guid, e.team_key;

create unique index driver_team_history_key on public.driver_team_history (driver_guid, team_key);
create index driver_team_history_team_idx on public.driver_team_history (team_key);

-- One row per team.
create materialized view public.team_stats as
with race as (
	-- one row per driver per race, so a driver listed twice in a result counts once
	select distinct on (e.team_key, e.session_id, e.driver_guid)
		e.team_key, e.session_id, e.driver_guid, e.position, e.num_laps, e.disqualified
	from public.team_entries e
	where e.type = 'RACE' and e.position is not null
	order by e.team_key, e.session_id, e.driver_guid, e.position
)
select
	e.team_key,
	mode() within group (order by e.team) as name,
	count(distinct e.driver_guid) as drivers,
	count(distinct e.session_id) as sessions,
	count(distinct e.session_id) filter (where e.type = 'RACE') as races,
	(select count(*) from race where race.team_key = e.team_key and position = 1 and num_laps > 0 and not disqualified) as wins,
	(select count(*) from race where race.team_key = e.team_key and position <= 3 and num_laps > 0 and not disqualified) as podiums,
	min(e.date) as first_date,
	max(e.date) as last_date,
	array_agg(distinct e.server_id) as server_ids
from public.team_entries e
group by e.team_key;

create unique index team_stats_key on public.team_stats (team_key);

create or replace function public.refresh_stats()
returns void
language sql
security definer
set search_path = ''
as $$
	refresh materialized view concurrently public.lap_records;
	refresh materialized view concurrently public.driver_stats;
	refresh materialized view concurrently public.track_stats;
	refresh materialized view concurrently public.driver_team_history;
	refresh materialized view concurrently public.team_stats;
$$;

revoke execute on function public.refresh_stats() from public, anon, authenticated;

revoke insert, update, delete, truncate on public.team_entries, public.driver_team_history, public.team_stats from anon, authenticated;
grant select on public.team_entries, public.driver_team_history, public.team_stats to anon, authenticated;
grant execute on function public.team_key(text) to anon, authenticated;
