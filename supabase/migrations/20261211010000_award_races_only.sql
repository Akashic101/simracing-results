-- Tracks and cars for achievements count races only, like races, wins and podiums.
-- (The first version also counted practice and qualifying sessions.)
-- Grants are kept by create or replace.

create or replace function public.award_achievements()
returns table (driver_guid text, achievement_key text)
language sql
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
	earned as (
		select s.driver_guid, a.key
		from stats s
		join public.achievements a on a.rule is not null
		where case a.rule
			when 'races' then s.races
			when 'wins' then s.wins
			when 'podiums' then s.podiums
			when 'clean_laps' then s.clean_laps
			when 'tracks' then s.tracks
			when 'cars' then s.cars
			when 'safety' then s.safety
		end >= a.threshold
	)
	insert into public.driver_achievements (driver_guid, achievement_key, source)
	select e.driver_guid, e.key, 'auto' from earned e
	on conflict do nothing
	returning driver_achievements.driver_guid, driver_achievements.achievement_key;
$$;
