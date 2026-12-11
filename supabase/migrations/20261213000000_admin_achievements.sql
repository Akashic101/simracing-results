-- Admin page: mods (Discord role "Mod") award achievements by hand and run the automatic check.
-- The site writes with the service role after checking the role; RLS stays public-read only.

-- Who awarded an achievement by hand (the mod's Discord name), for the admin log.
alter table public.driver_achievements add column if not exists awarded_by text;

-- The admin page runs the automatic check on demand.
grant execute on function public.award_achievements() to service_role;
