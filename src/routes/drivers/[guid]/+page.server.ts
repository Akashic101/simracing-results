import { error } from '@sveltejs/kit';
import { must } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

const RECENT_TEAM_MS = 30 * 24 * 3600 * 1000;

export const load: PageServerLoad = async ({ params }) => {
	const [stats, sessions, records, servers, teams] = await Promise.all([
		supabase.from('driver_stats').select('*').eq('guid', params.guid).maybeSingle(),
		supabase
			.from('sessions')
			.select(
				'id, file_name, type, variant, date, track_name, track_config, event_name, driver_count, server:servers!inner(slug, name), results!inner(position, car_model, best_lap_ms, num_laps, disqualified), session_cars(driver_team)'
			)
			.eq('results.driver_guid', params.guid)
			.eq('session_cars.driver_guid', params.guid)
			.order('date', { ascending: false })
			.limit(100),
		supabase
			.from('lap_records')
			.select('track_name, track_config, car_model, lap_time_ms, session_id, server_id, date')
			.eq('driver_guid', params.guid)
			.order('date', { ascending: false }),
		supabase.from('servers').select('id, name'),
		supabase
			.from('driver_team_history')
			.select('team_key, team, sessions, races, first_date, last_date')
			.eq('driver_guid', params.guid)
			.order('last_date', { ascending: false })
	]);

	const driver = must(stats);
	if (!driver) error(404, 'Driver not found');

	// Personal best per track + car over all servers.
	const best = new Map<string, NonNullable<ReturnType<typeof must<typeof records>>>[number]>();
	for (const r of must(records)) {
		const k = `${r.track_name}|${r.track_config}|${r.car_model}`;
		const cur = best.get(k);
		if (!cur || (r.lap_time_ms ?? Infinity) < (cur.lap_time_ms ?? Infinity)) best.set(k, r);
	}

	// Teams raced for within 30 days of the driver's last session: drivers can be in two
	// teams at once (different series), and a team from long ago is not "current".
	const teamHistory = must(teams);
	const lastSeen = driver.last_seen ? new Date(driver.last_seen).getTime() : 0;
	const recentTeams = teamHistory.filter(
		(t) => t.last_date && lastSeen - new Date(t.last_date).getTime() <= RECENT_TEAM_MS
	);

	const serverNames = new Map(must(servers).map((s) => [s.id, s.name]));
	return {
		driver,
		serverNames: (driver.server_ids ?? []).map((id) => serverNames.get(id)).filter(Boolean),
		sessions: must(sessions).map(({ session_cars, ...s }) => ({
			...s,
			team: session_cars.map((c) => c.driver_team?.trim()).find(Boolean) ?? null
		})),
		teamHistory,
		recentTeams,
		personalBests: [...best.values()].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
	};
};
