-- Home page: lap records per track, layout and car (fastest of all drivers, all servers), with
-- the runner-up, so the home page can show records set recently and by how much.

create view public.lap_record_holders with (security_invoker = true) as
with per_driver as (
	-- a driver's best on the combination, over all servers
	select distinct on (lr.track_name, lr.track_config, lr.car_model, lr.driver_guid)
		lr.track_name, lr.track_config, lr.car_model, lr.driver_guid, lr.driver_name,
		lr.lap_time_ms, lr.date, lr.session_id
	from public.lap_records lr
	where lr.car_model is not null
	order by lr.track_name, lr.track_config, lr.car_model, lr.driver_guid, lr.lap_time_ms, lr.date
),
ranked as (
	select p.*,
		row_number() over w as place,
		count(*) over (partition by p.track_name, p.track_config, p.car_model) as drivers
	from per_driver p
	window w as (partition by p.track_name, p.track_config, p.car_model order by p.lap_time_ms, p.date)
)
select
	r1.track_name,
	r1.track_config,
	r1.car_model,
	r1.driver_guid,
	r1.driver_name,
	r1.lap_time_ms,
	r1.date,
	r1.drivers,
	r2.lap_time_ms as runner_up_ms,
	r2.driver_name as runner_up_name,
	sv.slug as server_slug,
	s.file_name
from ranked r1
join public.sessions s on s.id = r1.session_id
join public.servers sv on sv.id = s.server_id
left join ranked r2
	on r2.track_name = r1.track_name and r2.track_config = r1.track_config
	and r2.car_model = r1.car_model and r2.place = 2
where r1.place = 1;

grant select on public.lap_record_holders to anon, authenticated;
