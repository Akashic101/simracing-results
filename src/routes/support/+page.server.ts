import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ setHeaders }) => {
	// The supporters list is filled by hand for now. Until the table exists (or while it's
	// empty) the wall is hidden.
	const { data } = await supabase
		.from('supporters')
		.select('display_name, tier, steam_guid')
		.order('sort_order')
		.order('display_name');

	setHeaders({ 'cache-control': 'public, max-age=300' });
	return { supporters: data ?? [] };
};
