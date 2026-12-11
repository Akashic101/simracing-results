import { servers } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	// Only the community's own servers (servers.listed); results of the others are still imported.
	const list = (await servers()).filter((s) => s.listed);
	const counts = await Promise.all(
		list.map(async (s) => {
			const [all, latest] = await Promise.all([
				supabase
					.from('sessions')
					.select('id', { count: 'exact', head: true })
					.eq('server_id', s.id),
				supabase
					.from('sessions')
					.select('date')
					.eq('server_id', s.id)
					.order('date', { ascending: false })
					.limit(1)
			]);
			return { sessions: all.count ?? 0, latest: latest.data?.[0]?.date ?? null };
		})
	);
	return { servers: list.map((s, i) => ({ ...s, ...counts[i] })) };
};
