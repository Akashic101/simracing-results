-- Race ratings: drivers who raced rate the race 1–10 (their car, the track, clean racing) and
-- may leave a comment. One rating per driver and race; they can change or delete it.
--
-- Who may rate: a signed-in user whose linked Steam id has a result in that race, for a car they
-- drove in it. Public by default: a private rating still counts in the averages, but its name,
-- car and comment are not shown.

create table public.race_ratings (
	session_id bigint not null references public.sessions (id) on delete cascade,
	driver_guid text not null,
	user_id uuid not null references auth.users (id) on delete cascade,
	car_model text not null,
	car_fun smallint not null check (car_fun between 1 and 10),
	car_quality smallint not null check (car_quality between 1 and 10),
	track_fun smallint not null check (track_fun between 1 and 10),
	track_quality smallint not null check (track_quality between 1 and 10),
	clean_racing smallint not null check (clean_racing between 1 and 10),
	comment text check (char_length(comment) between 1 and 1000),
	public boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	primary key (session_id, driver_guid)
);

create index race_ratings_user_idx on public.race_ratings (user_id);
create index race_ratings_car_idx on public.race_ratings (car_model);

create trigger race_ratings_updated_at before update on public.race_ratings
	for each row execute function public.set_updated_at();

-- True when the signed-in user's Steam id raced in this session (a race, not a duplicate copy)
-- with this car. Used by the policies, so a rating can't be made up.
create or replace function public.can_rate_race(p_session_id bigint, p_car_model text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.results r
		join public.sessions s on s.id = r.session_id
		where r.session_id = p_session_id
			and s.type = 'RACE'
			and s.duplicate_of is null
			and r.driver_guid = public.current_steam_guid()
			and r.car_model = p_car_model
	);
$$;

-- What everyone sees: every rating's scores; driver, car and comment only when public.
create view public.race_ratings_public as
select
	rr.session_id,
	rr.public,
	case when rr.public then rr.driver_guid end as driver_guid,
	case when rr.public then coalesce(nullif(ds.display_name, ''), d.name) end as driver_name,
	case when rr.public then rr.car_model end as car_model,
	rr.car_fun,
	rr.car_quality,
	rr.track_fun,
	rr.track_quality,
	rr.clean_racing,
	case when rr.public then rr.comment end as comment,
	rr.updated_at
from public.race_ratings rr
left join public.drivers d on d.guid = rr.driver_guid
left join public.driver_settings ds on ds.steam_guid = rr.driver_guid;

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------
alter table public.race_ratings enable row level security;

-- The table: each user reads and writes only their own ratings. Everyone else uses the view.
create policy "own ratings read" on public.race_ratings for select to authenticated
	using (user_id = auth.uid());
create policy "own ratings insert" on public.race_ratings for insert to authenticated
	with check (
		user_id = auth.uid()
		and driver_guid = public.current_steam_guid()
		and public.can_rate_race(session_id, car_model)
	);
create policy "own ratings update" on public.race_ratings for update to authenticated
	using (user_id = auth.uid())
	with check (
		user_id = auth.uid()
		and driver_guid = public.current_steam_guid()
		and public.can_rate_race(session_id, car_model)
	);
create policy "own ratings delete" on public.race_ratings for delete to authenticated
	using (user_id = auth.uid());

revoke all on public.race_ratings from anon;
revoke insert, update, delete, truncate on public.race_ratings from authenticated;
grant select, delete on public.race_ratings to authenticated;
grant insert (session_id, driver_guid, user_id, car_model, car_fun, car_quality, track_fun,
	track_quality, clean_racing, comment, public) on public.race_ratings to authenticated;
grant update (car_model, car_fun, car_quality, track_fun, track_quality, clean_racing, comment,
	public) on public.race_ratings to authenticated;

-- The view runs as its owner (it hides private details itself), read-only for everyone.
revoke all on public.race_ratings_public from anon, authenticated;
grant select on public.race_ratings_public to anon, authenticated;

revoke execute on function public.can_rate_race(bigint, text) from public, anon;
grant execute on function public.can_rate_race(bigint, text) to authenticated;
