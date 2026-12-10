import { fetchAll, servers } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [rows, serverList] = await Promise.all([
		fetchAll((from, to) =>
			supabase
				.from('car_catalog')
				.select(
					'model, name, brand, class, country, year, series, drivetrain, transmission, is_mod, bhp, weight_kg, pw_ratio, top_speed_kmh, image_url, server_ids, sessions, laps, drivers, last_date'
				)
				.order('name')
				.range(from, to)
		),
		servers()
	]);
	// View columns are typed as nullable; these never are.
	const cars = rows.map((c) => ({
		...c,
		model: c.model ?? '',
		name: c.name ?? c.model ?? '',
		series: c.series ?? [],
		server_ids: c.server_ids ?? [],
		is_mod: c.is_mod ?? true,
		sessions: c.sessions ?? 0,
		laps: c.laps ?? 0,
		drivers: c.drivers ?? 0
	}));
	return {
		cars,
		servers: serverList.map((s) => ({ id: s.id, slug: s.slug, name: s.name }))
	};
};
