-- Ratings and achievements.
--
-- Skill rating (ELO) and safety rating are calculated outside this project and written to the
-- old Supabase project. legacy/sync.ts copies them here every hour (driver_ratings, elo_changes):
-- treat both tables as a read-only mirror.
--
-- Achievements live here from now on. The definitions and the unlocks so far are imported from
-- the old project; threshold achievements (races, wins, podiums, laps, tracks, cars, safety)
-- are awarded here automatically after each scrape (source 'auto'); one-off achievements are
-- awarded by hand (source 'admin'). Unlocks copied from the old project keep source 'legacy'.

-- ---------------------------------------------------------------------------
-- Ratings (mirror)
-- ---------------------------------------------------------------------------
create table public.driver_ratings (
	driver_guid text primary key,
	elo integer not null,
	start_elo integer, -- null when the old project has none; see driver_rating_stats
	rank integer,
	percentile_rank integer,
	license text not null check (license in ('Rookie', 'Bronze', 'Silver', 'Gold')),
	next_license text,
	range_min integer, -- ELO range of the current licence
	range_max integer,
	safety_rating text check (safety_rating in ('S', 'A', 'B', 'C', 'D', 'E')),
	avg_contacts_per_minute numeric,
	total_collisions_weighted integer,
	total_driving_time_minutes integer,
	synced_at timestamptz not null default now()
);

create table public.elo_changes (
	id bigint primary key, -- id in the old project
	driver_guid text not null,
	date timestamptz not null,
	track text not null, -- = sessions.track_name
	elo_change numeric not null,
	platform text not null default 'AC'
);

create index elo_changes_driver_idx on public.elo_changes (driver_guid, date);

-- Rating per driver with history: start, peak, rated races, rank among rated drivers.
create view public.driver_rating_stats with (security_invoker = true) as
with history as (
	select
		e.driver_guid,
		count(*) as rated_races,
		sum(e.elo_change) as total_change,
		max(running) as max_running,
		max(e.date) as last_change
	from (
		select
			driver_guid,
			date,
			elo_change,
			sum(elo_change) over (partition by driver_guid order by date, id) as running
		from public.elo_changes
	) e
	group by e.driver_guid
)
select
	r.driver_guid,
	r.elo,
	coalesce(r.start_elo, round(r.elo - coalesce(h.total_change, 0))::integer) as start_elo,
	greatest(
		r.elo,
		round(coalesce(r.start_elo, r.elo - coalesce(h.total_change, 0)) + coalesce(greatest(h.max_running, 0), 0))::integer
	) as peak_elo,
	coalesce(h.rated_races, 0) as rated_races,
	h.last_change,
	r.rank,
	r.percentile_rank,
	(select count(*) from public.driver_ratings) as rated_drivers,
	r.license,
	r.next_license,
	r.range_min,
	r.range_max,
	r.safety_rating,
	r.avg_contacts_per_minute,
	r.synced_at
from public.driver_ratings r
left join history h on h.driver_guid = r.driver_guid;

-- ---------------------------------------------------------------------------
-- Achievements
-- ---------------------------------------------------------------------------
create table public.achievements (
	key text primary key check (key ~ '^[a-z0-9_]+$'),
	name text not null,
	description text not null,
	category text not null, -- races | safety | community | optional | special
	-- What an automatic achievement counts, with threshold: races, wins, podiums, clean_laps,
	-- tracks, cars or safety (threshold 1 = C … 4 = S). Null: awarded by hand.
	rule text check (rule in ('races', 'wins', 'podiums', 'clean_laps', 'tracks', 'cars', 'safety')),
	threshold integer,
	level smallint not null default 1 check (level between 1 and 4), -- 1 bronze … 4 hardest
	hidden boolean not null default false, -- shown only once unlocked
	icon_url text,
	sort_order integer not null default 0,
	legacy_id bigint unique, -- id in the old project
	created_at timestamptz not null default now(),
	check ((rule is null) or (threshold is not null))
);

create table public.driver_achievements (
	driver_guid text not null,
	achievement_key text not null references public.achievements (key) on update cascade on delete cascade,
	unlocked_at timestamptz not null default now(),
	source text not null default 'auto' check (source in ('legacy', 'auto', 'admin')),
	primary key (driver_guid, achievement_key)
);

create index driver_achievements_key_idx on public.driver_achievements (achievement_key);

-- How many drivers have each achievement. share = of all drivers with a rating or an unlock.
create view public.achievement_stats with (security_invoker = true) as
with population as (
	select count(*) as n
	from (
		select driver_guid from public.driver_ratings
		union
		select driver_guid from public.driver_achievements
	) p
)
select
	a.key,
	count(da.driver_guid) as unlocked,
	round(100.0 * count(da.driver_guid) / nullif((select n from population), 0), 1) as share
from public.achievements a
left join public.driver_achievements da on da.achievement_key = a.key
group by a.key;

-- Awards every automatic achievement a driver qualifies for and hasn't got yet.
-- Counts come from this project's results (driver_stats) and the synced safety rating.
-- Returns the new unlocks, for announcements.
create or replace function public.award_achievements()
returns table (driver_guid text, achievement_key text)
language sql
security definer
set search_path = ''
as $$
	with variety as (
		-- different tracks (circuits, any layout) and cars in any session
		select r.driver_guid, count(distinct s.track_name) as tracks, count(distinct r.car_model) as cars
		from public.results r
		join public.sessions s on s.id = r.session_id and s.duplicate_of is null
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

-- Pinned achievements must be unlocked (checked on save; an unlock is never taken back).
create or replace function public.check_pinned_achievements()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	missing text;
begin
	select p into missing
	from unnest(new.pinned_achievements) p
	where not exists (
		select 1 from public.driver_achievements da
		where da.driver_guid = new.steam_guid and da.achievement_key = p
	)
	limit 1;
	if missing is not null then
		raise exception 'achievement % is not unlocked', missing using errcode = 'check_violation';
	end if;
	if (select count(distinct p) from unnest(new.pinned_achievements) p) <> cardinality(new.pinned_achievements) then
		raise exception 'an achievement can only be pinned once' using errcode = 'check_violation';
	end if;
	return new;
end;
$$;

create trigger driver_settings_pinned before insert or update of pinned_achievements on public.driver_settings
	for each row execute function public.check_pinned_achievements();

-- ---------------------------------------------------------------------------
-- Access: public read, writes only with the service role (sync, scraper, admin page).
-- ---------------------------------------------------------------------------
alter table public.driver_ratings enable row level security;
alter table public.elo_changes enable row level security;
alter table public.achievements enable row level security;
alter table public.driver_achievements enable row level security;

create policy "public read" on public.driver_ratings for select to anon, authenticated using (true);
create policy "public read" on public.elo_changes for select to anon, authenticated using (true);
create policy "public read" on public.achievements for select to anon, authenticated using (true);
create policy "public read" on public.driver_achievements for select to anon, authenticated using (true);

revoke insert, update, delete, truncate on
	public.driver_ratings, public.elo_changes, public.achievements, public.driver_achievements,
	public.driver_rating_stats, public.achievement_stats
	from anon, authenticated;
grant select on
	public.driver_ratings, public.elo_changes, public.achievements, public.driver_achievements,
	public.driver_rating_stats, public.achievement_stats
	to anon, authenticated;

revoke execute on function public.award_achievements() from public, anon, authenticated;
revoke execute on function public.check_pinned_achievements() from public, anon, authenticated;

-- Achievement icons, uploaded by legacy/sync.ts (and later the admin page).
do $migration$
begin
	if exists (select 1 from pg_namespace where nspname = 'storage') then
		insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
		values ('achievements', 'achievements', true, array['image/webp', 'image/png'], 1048576)
		on conflict (id) do nothing;
	end if;
end;
$migration$;
