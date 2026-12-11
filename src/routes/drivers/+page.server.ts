import { fetchAll } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

// The whole list (a few hundred drivers) is sent at once: search and the letter bar work in
// the browser without a round trip.
export const load: PageServerLoad = async ({ url, setHeaders }) => {
	const drivers = await fetchAll((from, to) =>
		supabase
			.from('driver_stats')
			.select('guid, name, nation, races, sessions, first_seen, last_seen')
			.order('name')
			.order('guid')
			.range(from, to)
	);
	const newThisYear = drivers.filter(
		(d) => d.first_seen && new Date(d.first_seen).getUTCFullYear() === new Date().getUTCFullYear()
	).length;

	setHeaders({ 'cache-control': 'public, max-age=300' });
	return {
		drivers,
		nations: new Set(drivers.map((d) => d.nation).filter(Boolean)).size,
		newThisYear,
		q: url.searchParams.get('q') ?? '',
		letter: url.searchParams.get('letter') ?? '',
		all: url.searchParams.get('all') === '1'
	};
};
