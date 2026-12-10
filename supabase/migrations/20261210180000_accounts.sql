-- Accounts: drivers sign in with Discord (Supabase Auth) and link their Steam account once
-- with Steam OpenID. The Steam GUID is the key for everything racing-related, so the link
-- decides whose hub, settings and Wrapped an account can see.
--
-- The website's server verifies the Steam OpenID response and writes steam_guid with the
-- service role; a signed-in user can never set it themselves.
-- The 104 links already confirmed in the old project (steam_discord_id_map) go into
-- legacy_steam_links during the data move; those drivers are linked on their first sign-in.

create table public.accounts (
	user_id uuid primary key references auth.users (id) on delete cascade,
	discord_id text not null unique,
	discord_name text,
	discord_avatar_url text,
	steam_guid text unique check (steam_guid ~ '^7656119[0-9]{10}$'),
	steam_linked_at timestamptz,
	steam_link_source text check (steam_link_source in ('steam_openid', 'legacy', 'admin')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	check ((steam_guid is null) = (steam_linked_at is null))
);

create trigger accounts_updated_at before update on public.accounts
	for each row execute function public.set_updated_at();

-- Discord ↔ Steam pairs confirmed before this site existed. Read only by the sign-in trigger.
create table public.legacy_steam_links (
	discord_id text primary key,
	steam_guid text not null unique check (steam_guid ~ '^7656119[0-9]{10}$'),
	imported_at timestamptz not null default now()
);

-- Creates (or refreshes) the account when a Discord identity is added in Supabase Auth,
-- and links Steam right away when the Discord id is in legacy_steam_links and the Steam
-- account isn't linked to anyone else yet.
create or replace function public.handle_discord_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	legacy_guid text;
begin
	if new.provider <> 'discord' then
		return new;
	end if;

	insert into public.accounts (user_id, discord_id, discord_name, discord_avatar_url)
	values (
		new.user_id,
		new.provider_id,
		coalesce(new.identity_data -> 'custom_claims' ->> 'global_name', new.identity_data ->> 'full_name', new.identity_data ->> 'name'),
		new.identity_data ->> 'avatar_url'
	)
	on conflict (user_id) do update set
		discord_name = excluded.discord_name,
		discord_avatar_url = excluded.discord_avatar_url;

	select l.steam_guid into legacy_guid
	from public.legacy_steam_links l
	where l.discord_id = new.provider_id
		and not exists (select 1 from public.accounts a where a.steam_guid = l.steam_guid);

	if legacy_guid is not null then
		update public.accounts
		set steam_guid = legacy_guid, steam_linked_at = now(), steam_link_source = 'legacy'
		where user_id = new.user_id and steam_guid is null;
	end if;

	return new;
end;
$$;

create trigger on_discord_identity
	after insert or update of identity_data on auth.identities
	for each row execute function public.handle_discord_identity();

-- The signed-in user's Steam GUID (null when not signed in or not linked). Used by policies.
create or replace function public.current_steam_guid()
returns text
language sql
stable
security definer
set search_path = ''
as $$
	select a.steam_guid from public.accounts a where a.user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Driver settings: one row per driver, edited in the hub. Public by default.
-- A driver without a row uses the defaults (public profile, not on the supporters wall,
-- Wrapped private, no pinned achievements).
-- ---------------------------------------------------------------------------
create table public.driver_settings (
	steam_guid text primary key check (steam_guid ~ '^7656119[0-9]{10}$'),
	display_name text check (display_name is null or length(btrim(display_name)) between 2 and 32),
	nation text check (nation is null or nation ~ '^[A-Z]{3}$'), -- Assetto Corsa's 3-letter codes
	profile_public boolean not null default true,
	list_as_supporter boolean not null default false,
	wrapped_shared boolean not null default false,
	-- Up to 5 achievement keys, in display order. Checked against the driver's unlocked
	-- achievements once achievements live in this project (data move).
	pinned_achievements text[] not null default '{}'
		check (cardinality(pinned_achievements) <= 5 and array_position(pinned_achievements, null) is null),
	updated_at timestamptz not null default now()
);

create trigger driver_settings_updated_at before update on public.driver_settings
	for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------
alter table public.accounts enable row level security;
alter table public.legacy_steam_links enable row level security;
alter table public.driver_settings enable row level security;

-- Accounts hold Discord ids: only the owner reads their row, nobody writes it directly.
create policy "own account" on public.accounts for select to authenticated
	using (user_id = auth.uid());
revoke all on public.accounts from anon;
revoke insert, update, delete, truncate on public.accounts from authenticated;

-- No policies: only the service role and the sign-in trigger use it.
revoke all on public.legacy_steam_links from anon, authenticated;

-- Settings are what a driver chose to show, so everyone can read them;
-- a linked driver inserts and updates only their own row, only these columns.
create policy "public read" on public.driver_settings for select to anon, authenticated using (true);
create policy "own settings insert" on public.driver_settings for insert to authenticated
	with check (steam_guid = public.current_steam_guid());
create policy "own settings update" on public.driver_settings for update to authenticated
	using (steam_guid = public.current_steam_guid())
	with check (steam_guid = public.current_steam_guid());

revoke insert, update, delete, truncate on public.driver_settings from anon, authenticated;
grant select on public.driver_settings to anon, authenticated;
grant insert (steam_guid, display_name, nation, profile_public, list_as_supporter, wrapped_shared, pinned_achievements)
	on public.driver_settings to authenticated;
grant update (display_name, nation, profile_public, list_as_supporter, wrapped_shared, pinned_achievements)
	on public.driver_settings to authenticated;

revoke execute on function public.handle_discord_identity() from public, anon, authenticated;
revoke execute on function public.current_steam_guid() from public;
grant execute on function public.current_steam_guid() to anon, authenticated;
