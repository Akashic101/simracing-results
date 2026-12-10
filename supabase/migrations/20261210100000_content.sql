-- Car and track catalogue, scraped from the servers' content pages (npm run scrape:content).
-- One row per car model / track layout across all servers; server_ids lists where it is installed.
-- Images are downloaded, compressed to WebP and stored in the public "content" storage bucket.

create table public.content_cars (
	model text primary key, -- folder name, e.g. ks_porsche_911_gt3_r_2016 (= laps.car_model)
	name text not null,
	brand text,
	class text, -- as set by the car's author: race, street, …
	country text,
	year smallint,
	author text,
	description text, -- plain text (HTML stripped, <br> kept as newlines)
	tags text[] not null default '{}',
	series text[] not null default '{}', -- tags starting with "#", e.g. #GTC60
	drivetrain text check (drivetrain in ('RWD', 'FWD', 'AWD')),
	transmission text, -- manual, semiautomatic, automatic, sequential …
	is_mod boolean not null default true, -- false for Kunos (default) content
	download_url text,
	bhp integer,
	torque_nm integer,
	weight_kg integer,
	top_speed_kmh integer,
	acceleration_s real, -- 0–100 km/h
	pw_ratio real, -- kg per hp
	specs jsonb, -- raw specs as written in ui_car.json
	skins text[] not null default '{}',
	image_url text, -- public URL of the compressed preview (first skin)
	skin_images jsonb not null default '[]', -- [{ skin, url }] small thumbnails
	server_ids smallint[] not null default '{}',
	updated_at timestamptz not null default now()
);

create index content_cars_brand_idx on public.content_cars (brand);

create table public.content_tracks (
	track_name text not null, -- folder name (= sessions.track_name)
	track_config text not null default '', -- layout folder, '' when the track has none
	name text not null, -- layout name from ui_track.json
	track_title text not null, -- circuit name as listed on the server
	country text,
	city text,
	description text,
	tags text[] not null default '{}',
	length_m integer,
	width text, -- as written, often a range like "8-12 m"
	pitboxes integer,
	run text, -- clockwise / counter-clockwise …
	year smallint,
	author text,
	is_mod boolean not null default true,
	download_url text,
	preview_url text,
	map_url text,
	server_ids smallint[] not null default '{}',
	updated_at timestamptz not null default now(),
	primary key (track_name, track_config)
);

create index content_tracks_country_idx on public.content_tracks (country);

-- Source image → uploaded copy, so unchanged images are not downloaded again.
create table public.content_images (
	path text primary key, -- path in the storage bucket
	source_url text not null,
	source_etag text, -- Last-Modified + Content-Length of the source
	updated_at timestamptz not null default now()
);

alter table public.content_cars enable row level security;
alter table public.content_tracks enable row level security;
alter table public.content_images enable row level security;
create policy "public read" on public.content_cars for select to anon, authenticated using (true);
create policy "public read" on public.content_tracks for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.content_cars, public.content_tracks from anon, authenticated;
revoke all on public.content_images from anon, authenticated;
grant select on public.content_cars, public.content_tracks to anon, authenticated;

-- How much each car model has been driven on our servers.
create materialized view public.car_stats as
select
	l.car_model,
	count(distinct l.session_id) as sessions,
	count(*) as laps,
	count(distinct l.driver_guid) as drivers,
	min(s.date) as first_date,
	max(s.date) as last_date
from public.laps l
join public.sessions s on s.id = l.session_id
where s.duplicate_of is null and l.car_model is not null
group by l.car_model;

create unique index car_stats_key on public.car_stats (car_model);

-- Catalogue + usage, for the website.
create view public.car_catalog with (security_invoker = true) as
select
	c.*,
	coalesce(cs.sessions, 0) as sessions,
	coalesce(cs.laps, 0) as laps,
	coalesce(cs.drivers, 0) as drivers,
	cs.last_date
from public.content_cars c
left join public.car_stats cs on cs.car_model = c.model;

create view public.track_catalog with (security_invoker = true) as
select
	t.*,
	ti.name as circuit,
	ti.year as circuit_year,
	coalesce(ti.decade, false) as decade,
	ti.layout,
	coalesce(ts.sessions, 0) as sessions,
	coalesce(ts.races, 0) as races,
	coalesce(ts.laps, 0) as laps,
	ts.last_date
from public.content_tracks t
left join public.track_info ti using (track_name, track_config)
left join public.track_stats ts using (track_name, track_config);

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
$$;

revoke execute on function public.refresh_stats() from public, anon, authenticated;
revoke insert, update, delete, truncate on public.car_stats, public.car_catalog, public.track_catalog from anon, authenticated;
grant select on public.car_stats, public.car_catalog, public.track_catalog to anon, authenticated;
