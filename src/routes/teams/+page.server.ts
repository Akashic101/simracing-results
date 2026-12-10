import { must } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const rows = must(
		await supabase
			.from('team_stats')
			.select('team_key, name, drivers, sessions, races, wins, podiums, first_date, last_date')
			.order('last_date', { ascending: false })
	);
	return {
		teams: rows.map((t) => ({ ...t, team_key: t.team_key ?? '', name: t.name ?? t.team_key ?? '' }))
	};
};
