import { error } from '@sveltejs/kit';
import { supabase } from '#lib/server/supabase.ts';
import { isWrappedFile, WRAPPED_BUCKET, WRAPPED_YEAR } from '#lib/wrapped.ts';
import type { RequestHandler } from './$types';

/**
 * One card of a shared Wrapped. Served by the site rather than with a signed URL, so link
 * previews (Discord, Bluesky) keep working after a signed URL would have expired.
 * The anon client reads it, so storage serves it only while the driver shares their Wrapped.
 */
export const GET: RequestHandler = async ({ params }) => {
	if (!/^7656119\d{10}$/.test(params.guid) || !isWrappedFile(params.file)) error(404, 'Not found');
	const { data, error: err } = await supabase.storage
		.from(WRAPPED_BUCKET)
		.download(`${WRAPPED_YEAR}/${params.guid}/${params.file}`);
	if (err) error(404, 'Not found');
	return new Response(data, {
		headers: {
			'content-type': 'image/webp',
			// Short, so turning sharing off takes effect soon; ?v= changes after a regeneration.
			'cache-control': 'public, max-age=300',
			'x-content-type-options': 'nosniff'
		}
	});
};
