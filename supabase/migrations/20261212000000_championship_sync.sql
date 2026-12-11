-- Championships scraped from Server Manager (scraper/championships.ts).
--
-- Until now results were grouped by the sessions' event_name, which Server Manager mostly leaves
-- empty, so every race of a championship fell into one "round", and there were no points.
-- The sync now reads each championship's export (GET /championship/<id>/export): classes and
-- their points, rounds, entrants and every session's results. It scores them the way Server
-- Manager does (checked against its own standings pages) and stores the outcome in the tables
-- below, which replace the views of the same name.

-- ---------------------------------------------------------------------------
-- Championships: settings from Server Manager
-- ---------------------------------------------------------------------------
alter table public.championships
	add column ignore_worst_rounds smallint not null default 0 check (ignore_worst_rounds >= 0);

-- Where each Server Manager championship lives and when the sync last read it.
alter table public.championship_manager_ids
	add column server_id smallint references public.servers (id) on delete set null,
	add column name text,
	add column progress numeric(5, 2),
	-- Progress, events, classes and entrants from the championship list: the export is only
	-- downloaded again when these change (or the championship isn't finished).
	add column fingerprint text,
	add column manager_updated_at timestamptz,
	add column synced_at timestamptz;

-- Server Manager championships the sync leaves out (tests, templates).
create table public.championship_manager_ignored (
	manager_id text primary key,
	reason text
);
insert into public.championship_manager_ignored (manager_id, reason) values
	('620689a5-8f17-4a33-bd0f-89ad1abb30f9', 'Load Test on server 3');

-- ---------------------------------------------------------------------------
-- Classes, rounds, entries
-- ---------------------------------------------------------------------------
create table public.championship_classes (
	championship_id bigint not null references public.championships (id) on delete cascade,
	class_id text not null, -- Server Manager's class id
	name text not null default '',
	color text,
	sort_order smallint not null default 0,
	cars text[] not null default '{}',
	points numeric[] not null default '{}', -- for P1, P2, …
	points_fastest_lap numeric not null default 0,
	points_pole numeric not null default 0,
	second_race_multiplier numeric not null default 1,
	required_race_time_pct numeric not null default 0,
	primary key (championship_id, class_id)
);

create table public.championship_rounds (
	championship_id bigint not null references public.championships (id) on delete cascade,
	round_number smallint not null check (round_number > 0),
	manager_event_id text not null,
	name text not null default '',
	track_name text not null default '',
	track_config text not null default '',
	points_multiplier numeric not null default 1, -- 0: the round doesn't count
	drop_allowed boolean not null default true, -- may be one of a driver's dropped rounds
	scheduled_at timestamptz,
	completed_at timestamptz,
	-- [{key, type, label, file, completed_at, scores}] in running order
	sessions jsonb not null default '[]',
	primary key (championship_id, round_number)
);

alter table public.championship_entries
	add column class_id text,
	add column skin text;
alter table public.championship_entries drop constraint championship_entries_team_name_check;
alter table public.championship_entries add constraint championship_entries_team_name_check
	check (team_name is null or length(btrim(team_name)) between 1 and 100);

-- ---------------------------------------------------------------------------
-- Results and standings, as scored by the sync (were views)
-- ---------------------------------------------------------------------------
drop view public.championship_team_standings;
drop view public.championship_standings;
drop view public.championship_race_results;

-- Points now live per class (championship_classes.points); the views above were its only users.
alter table public.championships drop column points;

-- One row per car per scoring session. driver_guid is a Steam id, or several joined by ";"
-- for a car shared in a driver swap.
create table public.championship_results (
	championship_id bigint not null references public.championships (id) on delete cascade,
	round_number smallint not null,
	session_key text not null, -- RACE, RACEx2, or a race-weekend session id
	session_file text, -- = sessions.file_name on the championship's server
	session_id bigint references public.sessions (id) on delete set null,
	class_id text not null,
	driver_guid text not null,
	driver_name text not null,
	team_name text,
	car_model text,
	position smallint not null, -- within the class
	grid_position smallint,
	laps integer not null default 0,
	total_time_ms bigint not null default 0,
	best_lap_ms integer,
	disqualified boolean not null default false,
	classified boolean not null default false, -- scored (finished with enough race time)
	fastest_lap boolean not null default false,
	pole boolean not null default false,
	points numeric not null default 0,
	primary key (championship_id, round_number, session_key, class_id, driver_guid)
);
create index championship_results_driver_idx on public.championship_results (driver_guid);

create table public.championship_standings (
	championship_id bigint not null references public.championships (id) on delete cascade,
	class_id text not null,
	driver_guid text not null,
	driver_name text not null,
	team_name text,
	standing integer not null,
	points numeric not null default 0,
	round_points jsonb not null default '{}', -- {"<round>": points} before dropped rounds
	dropped_rounds smallint[] not null default '{}',
	penalty numeric not null default 0,
	starts integer not null default 0,
	wins integer not null default 0,
	podiums integer not null default 0,
	best_finish integer,
	primary key (championship_id, class_id, driver_guid)
);
create index championship_standings_driver_idx on public.championship_standings (driver_guid);

create table public.championship_team_standings (
	championship_id bigint not null references public.championships (id) on delete cascade,
	class_id text not null,
	team_name text not null,
	standing integer not null,
	points numeric not null default 0,
	penalty numeric not null default 0,
	drivers integer not null default 0,
	wins integer not null default 0,
	podiums integer not null default 0,
	primary key (championship_id, class_id, team_name)
);

-- ---------------------------------------------------------------------------
-- Access: public read; writes only with the service role (the sync).
-- ---------------------------------------------------------------------------
alter table public.championship_manager_ignored enable row level security;
alter table public.championship_classes enable row level security;
alter table public.championship_rounds enable row level security;
alter table public.championship_results enable row level security;
alter table public.championship_standings enable row level security;
alter table public.championship_team_standings enable row level security;

create policy "public read" on public.championship_classes for select to anon, authenticated using (true);
create policy "public read" on public.championship_rounds for select to anon, authenticated using (true);
create policy "public read" on public.championship_results for select to anon, authenticated using (true);
create policy "public read" on public.championship_standings for select to anon, authenticated using (true);
create policy "public read" on public.championship_team_standings for select to anon, authenticated using (true);

revoke all on public.championship_manager_ignored from anon, authenticated;
revoke insert, update, delete, truncate on
	public.championship_classes, public.championship_rounds, public.championship_results,
	public.championship_standings, public.championship_team_standings
	from anon, authenticated;
grant select on
	public.championship_classes, public.championship_rounds, public.championship_results,
	public.championship_standings, public.championship_team_standings
	to anon, authenticated;
