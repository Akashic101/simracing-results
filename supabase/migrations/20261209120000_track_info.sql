-- Readable circuit name, year and layout for every track folder + layout combination.
-- The scraper fills rows with source = 'auto' (inferred from the folder names) and keeps
-- them up to date. Set source = 'manual' after correcting a row by hand: the scraper
-- then leaves it alone.
create table public.track_info (
	track_name text not null,
	track_config text not null default '',
	name text not null,
	year smallint check (year between 1890 and 2100),
	decade boolean not null default false, -- year is the first year of a decade ("1960s")
	layout text, -- null for the default layout
	source text not null default 'auto' check (source in ('auto', 'manual')),
	updated_at timestamptz not null default now(),
	primary key (track_name, track_config)
);

create index track_info_name_idx on public.track_info (name, year);

alter table public.track_info enable row level security;
create policy "public read" on public.track_info for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.track_info from anon, authenticated;
grant select on public.track_info to anon, authenticated;

-- Track statistics with name, year and layout (falls back to the folder names).
create view public.tracks with (security_invoker = true) as
select
	ts.track_name,
	ts.track_config,
	coalesce(ti.name, ts.track_name) as name,
	ti.year,
	coalesce(ti.decade, false) as decade,
	ti.layout,
	ts.sessions,
	ts.races,
	ts.laps,
	ts.first_date,
	ts.last_date,
	ts.server_ids
from public.track_stats ts
left join public.track_info ti using (track_name, track_config);

revoke insert, update, delete, truncate on public.tracks from anon, authenticated;
grant select on public.tracks to anon, authenticated;
