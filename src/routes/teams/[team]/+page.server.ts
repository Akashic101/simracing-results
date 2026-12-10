import { error } from '@sveltejs/kit';
import { must, servers } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const key = params.team;
	const [stats, drivers, entries, serverList] = await Promise.all([
		supabase.from('team_stats').select('*').eq('team_key', key).maybeSingle(),
		supabase
			.from('driver_team_history')
			.select('driver_guid, team, sessions, races, first_date, last_date')
			.eq('team_key', key)
			.order('last_date', { ascending: false }),
		supabase
			.from('team_entries')
			.select(
				'session_id, server_id, file_name, type, variant, date, track_name, track_config, event_name, driver_count, driver_guid, driver_name, car_model, position, best_lap_ms, disqualified'
			)
			.eq('team_key', key)
			.in('type', ['RACE', 'QUALIFY'])
			.order('date', { ascending: false })
			.limit(150),
		servers()
	]);

	const team = must(stats);
	if (!team) error(404, 'Team not found');

	const driverRows = must(drivers);
	const names = driverRows.length
		? must(
				await supabase
					.from('drivers')
					.select('guid, name, nation')
					.in(
						'guid',
						driverRows.map((d) => d.driver_guid ?? '')
					)
			)
		: [];
	const byGuid = new Map(names.map((n) => [n.guid, n]));
	const slugById = new Map(serverList.map((s) => [s.id, s.slug]));

	// Group the team's entries by session: several team drivers can be in one session.
	type Entry = NonNullable<ReturnType<typeof must<typeof entries>>>[number];
	const sessions = new Map<number, { session: Entry; serverSlug: string; drivers: Entry[] }>();
	for (const e of must(entries)) {
		if (e.session_id === null) continue;
		const group = sessions.get(e.session_id) ?? {
			session: e,
			serverSlug: slugById.get(e.server_id ?? -1) ?? '',
			drivers: []
		};
		group.drivers.push(e);
		sessions.set(e.session_id, group);
	}

	return {
		team: { ...team, name: team.name ?? key },
		key,
		drivers: driverRows.map((d) => ({
			...d,
			name: byGuid.get(d.driver_guid ?? '')?.name ?? d.driver_guid ?? '?',
			nation: byGuid.get(d.driver_guid ?? '')?.nation ?? null
		})),
		sessions: [...sessions.values()].map((s) => ({
			...s,
			drivers: s.drivers.toSorted((a, b) => (a.position ?? 999) - (b.position ?? 999))
		}))
	};
};
