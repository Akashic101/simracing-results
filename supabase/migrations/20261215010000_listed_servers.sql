-- Which servers the site shows on the home page ("Live on the servers") and on /servers.
-- Results of every enabled server are still imported and shown in the results list.
alter table public.servers add column if not exists listed boolean not null default false;

update public.servers set listed = slug in ('server-1', 'server-2', 'server-3', 'league-1');
