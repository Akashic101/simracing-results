-- Syndicate League Server 1 on port 8692 was missing from the initial list.
insert into public.servers (slug, name, base_url, enabled, sort_order)
values ('league-1', 'Syndicate League Server 1', 'http://138.201.226.34:8692', true, 7)
on conflict do nothing;

-- Keep the (disabled) BUSR servers after it.
update public.servers set sort_order = sort_order + 1 where slug in ('busr-fun', 'busr-test') and sort_order <= 7;
