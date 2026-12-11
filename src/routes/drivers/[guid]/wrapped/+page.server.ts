import { error } from '@sveltejs/kit';
import { readManifest } from '#lib/server/wrapped.ts';
import { supabase } from '#lib/server/supabase.ts';
import { driverWrappedFileHref } from '#lib/links.ts';
import { cardLabel, SHARE_FILE, storyCards, WRAPPED_YEAR } from '#lib/wrapped.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	if (!/^7656119\d{10}$/.test(params.guid)) error(404, 'Not found');
	const year = WRAPPED_YEAR;

	// The anon client: storage only serves the folder when the driver shares their Wrapped.
	const [manifest, settings, driver] = await Promise.all([
		readManifest(supabase, year, params.guid),
		supabase
			.from('driver_settings')
			.select('display_name')
			.eq('steam_guid', params.guid)
			.maybeSingle(),
		supabase.from('drivers').select('name').eq('guid', params.guid).maybeSingle()
	]);
	if (!manifest) error(404, "This Wrapped isn't shared");

	// Short, so turning sharing off takes effect soon.
	setHeaders({ 'cache-control': 'public, max-age=60' });
	const src = (name: string) => driverWrappedFileHref(params.guid, name, manifest.version);
	const share = manifest.files.find((f) => f.name === SHARE_FILE);
	return {
		year,
		guid: params.guid,
		name: settings.data?.display_name ?? driver.data?.name ?? 'A driver',
		cards: storyCards(manifest).map((f) => ({ ...f, label: cardLabel(f.name), src: src(f.name) })),
		share: share ? { ...share, src: src(share.name) } : null
	};
};
