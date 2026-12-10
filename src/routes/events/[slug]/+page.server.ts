import { error } from '@sveltejs/kit';
import { fetchAll, must } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	const championship = must(
		await supabase.from('championships').select('*').eq('slug', params.slug).maybeSingle()
	);
	if (!championship) error(404, 'Championship not found');

	const [standings, teams, results] = await Promise.all([
		supabase
			.from('championship_standings')
			.select('*')
			.eq('championship_id', championship.id)
			.order('standing'),
		supabase
			.from('championship_team_standings')
			.select('*')
			.eq('championship_id', championship.id)
			.order('standing'),
		fetchAll((from, to) =>
			supabase
				.from('championship_race_results')
				.select(
					'round_number, race_in_round, round_name, session_id, date, track_name, track_config, driver_guid, driver_name, position, classified'
				)
				.eq('championship_id', championship.id)
				.order('session_id')
				.order('position')
				.range(from, to)
		)
	]);

	// One entry per round: track, date and the winner of each race in it.
	const rounds = new Map<
		number,
		{
			number: number;
			name: string;
			date: string;
			track: string;
			config: string;
			winners: { guid: string; name: string }[];
		}
	>();
	for (const r of results) {
		const n = r.round_number ?? 0;
		const round = rounds.get(n) ?? {
			number: n,
			name: r.round_name,
			date: r.date,
			track: r.track_name,
			config: r.track_config,
			winners: []
		};
		if (r.classified && r.position === 1 && r.driver_guid)
			round.winners.push({ guid: r.driver_guid, name: r.driver_name ?? '' });
		rounds.set(n, round);
	}

	setHeaders({ 'cache-control': 'public, max-age=120' });
	return {
		championship,
		standings: must(standings),
		teams: must(teams),
		rounds: [...rounds.values()].sort((a, b) => a.number - b.number)
	};
};
