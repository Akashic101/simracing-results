import { must, servers } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 50;

export const load: PageServerLoad = async ({ url }) => {
	const server = url.searchParams.get('server') ?? '';
	const type = url.searchParams.get('type') ?? '';
	const track = url.searchParams.get('track') ?? '';
	const q = (url.searchParams.get('q') ?? '').trim();
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	let query = supabase
		.from('sessions')
		.select(
			'id, file_name, type, variant, date, track_name, track_config, event_name, driver_count, lap_count, leader_name, leader_guid, server:servers!inner(slug, name)',
			{ count: 'exact' }
		)
		.is('duplicate_of', null)
		.order('date', { ascending: false })
		.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

	if (server) query = query.eq('server.slug', server);
	if (type === 'time-attack') query = query.eq('variant', 'time-attack');
	else if (type === 'PRACTICE')
		query = query.eq('type', 'PRACTICE').or('variant.is.null,variant.neq.time-attack');
	else if (type) query = query.eq('type', type);
	if (track) query = query.eq('track_name', track);
	if (q) query = query.ilike('event_name', `%${q.replace(/[%_]/g, '\\$&')}%`);

	const [sessions, serverList, options] = await Promise.all([
		query,
		servers(),
		supabase.rpc('session_filter_options')
	]);

	const opts = must(options);
	return {
		sessions: must(sessions),
		total: sessions.count ?? 0,
		page,
		pageSize: PAGE_SIZE,
		filters: { server, type, track, q },
		servers: serverList,
		tracks: opts
			.filter((o) => o.kind === 'track')
			.map((o) => ({ value: o.value, sessions: o.sessions }))
	};
};
