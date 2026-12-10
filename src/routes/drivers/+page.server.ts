import { must } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 50;
const SORTS = ['sessions', 'races', 'wins', 'podiums', 'laps', 'last_seen'] as const;
type Sort = (typeof SORTS)[number];

export const load: PageServerLoad = async ({ url }) => {
	const q = (url.searchParams.get('q') ?? '').trim();
	const sortParam = url.searchParams.get('sort') as Sort | null;
	const sort: Sort = sortParam && SORTS.includes(sortParam) ? sortParam : 'sessions';
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	let query = supabase
		.from('driver_stats')
		.select('guid, name, nation, sessions, races, wins, podiums, poles, laps, last_seen', {
			count: 'exact'
		})
		.order(sort, { ascending: false })
		.order('name')
		.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
	if (q) query = query.ilike('name', `%${q.replace(/[%_]/g, '\\$&')}%`);

	const res = await query;
	return { drivers: must(res), total: res.count ?? 0, page, pageSize: PAGE_SIZE, q, sort };
};
