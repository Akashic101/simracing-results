import { error, redirect } from '@sveltejs/kit';
import { fetchAll, must } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const session = must(
		await supabase
			.from('sessions')
			.select(
				'id, file_name, type, variant, date, track_name, track_config, event_name, championship_id, format_version, duplicate_of, driver_count, lap_count, event_count, server:servers!inner(slug, name, base_url)'
			)
			.eq('server.slug', params.server)
			.eq('file_name', params.file)
			.maybeSingle()
	);
	if (!session) error(404, 'Session not found');

	if (session.duplicate_of !== null) {
		const original = must(
			await supabase
				.from('sessions')
				.select('file_name, server:servers!inner(slug)')
				.eq('id', session.duplicate_of)
				.maybeSingle()
		);
		if (original) redirect(301, `/sessions/${original.server.slug}/${original.file_name}`);
	}

	const id = session.id;
	const [results, cars, laps, events, penalties, copies] = await Promise.all([
		supabase.from('results').select('*').eq('session_id', id).order('position'),
		supabase
			.from('session_cars')
			.select('car_id, model, skin, driver_guid, driver_team, driver_nation')
			.eq('session_id', id),
		fetchAll((from, to) =>
			supabase
				.from('laps')
				.select(
					'idx, lap_number, car_id, driver_guid, driver_name, car_model, lap_time_ms, sectors_ms, cuts, tyre, ambient_temp, road_temp, grip'
				)
				.eq('session_id', id)
				.order('idx')
				.range(from, to)
		),
		fetchAll((from, to) =>
			supabase
				.from('events')
				.select(
					'idx, type, driver_guid, driver_name, other_driver_guid, other_driver_name, impact_speed, after_session_end, replay_url, occurred_at'
				)
				.eq('session_id', id)
				.order('idx')
				.range(from, to)
		),
		supabase.from('penalties').select('*').eq('session_id', id).order('idx'),
		supabase.from('sessions').select('server:servers!inner(name)').eq('duplicate_of', id)
	]);

	return {
		session,
		results: must(results),
		cars: must(cars),
		laps,
		events,
		penalties: must(penalties),
		alsoOn: must(copies).map((c) => c.server.name),
		sourceUrl: `${session.server.base_url}/results/download/${encodeURIComponent(session.file_name)}.json`
	};
};
