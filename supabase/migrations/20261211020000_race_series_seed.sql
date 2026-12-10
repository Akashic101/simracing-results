-- The race nights running now, so the calendar sync can split sesh titles
-- ("AC - Vintage Wednesday - TCL60s at Lydden Hill") into series and event.
-- Weekday and start time are what the Discord events have used in 2026 (Europe/Berlin).
-- Descriptions and more series are added by hand (admin page later); existing rows are kept.
insert into public.race_series (slug, name, weekday, start_time, sort_order)
values
	('tuesday-shenanigans', 'Tuesday Shenanigans', 2, '21:00', 1),
	('vintage-wednesday', 'Vintage Wednesday', 3, '21:00', 2)
on conflict (slug) do nothing;
