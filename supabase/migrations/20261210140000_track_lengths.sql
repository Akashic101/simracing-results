-- Track lengths that are safe for distance calculations (laps × length).
-- Some layouts copy the full circuit's length into ui_track.json although they are only a
-- section of it (e.g. Targa Florio "full_practice": 71.8 km, but laps take 47 seconds). A
-- length counts only if the layout's median lap time gives a believable average speed.
create materialized view public.track_lengths as
with lap_times as (
	select
		s.track_name,
		coalesce(s.track_config, '') as track_config,
		percentile_cont(0.5) within group (order by l.lap_time_ms) as median_lap_ms,
		count(*) as laps
	from public.laps l
	join public.sessions s on s.id = l.session_id
	where s.duplicate_of is null and l.lap_time_ms > 0
	group by 1, 2
)
select
	ct.track_name,
	ct.track_config,
	ct.length_m,
	lt.median_lap_ms,
	round((ct.length_m / (lt.median_lap_ms / 1000.0) * 3.6)::numeric, 1) as median_kmh,
	-- 400 km/h is above any real lap average (Indy 500 laps are ~340 km/h here).
	lt.median_lap_ms is null or ct.length_m / (lt.median_lap_ms / 1000.0) * 3.6 <= 400 as plausible
from public.content_tracks ct
left join lap_times lt using (track_name, track_config)
where ct.length_m is not null;

create unique index track_lengths_key on public.track_lengths (track_name, track_config);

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
	refresh materialized view concurrently public.car_stats;
	refresh materialized view concurrently public.track_lengths;
$$;

revoke execute on function public.refresh_stats() from public, anon, authenticated;
revoke insert, update, delete, truncate on public.track_lengths from anon, authenticated;
grant select on public.track_lengths to anon, authenticated;
