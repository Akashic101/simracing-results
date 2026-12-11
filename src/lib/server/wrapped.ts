import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '#lib/database.types.ts';
import { parseManifest, WRAPPED_BUCKET, type WrappedManifest } from '#lib/wrapped.ts';

/**
 * A driver's Wrapped manifest, read with the given client. Storage policies decide access:
 * the visitor's own client reads only their own folder, the anon client only shared ones.
 * Null when there is none or it can't be read.
 */
export async function readManifest(
	client: SupabaseClient<Database>,
	year: number,
	guid: string
): Promise<WrappedManifest | null> {
	const { data, error } = await client.storage
		.from(WRAPPED_BUCKET)
		.download(`${year}/${guid}/manifest.json`);
	if (error) return null;
	try {
		const m = parseManifest(JSON.parse(await data.text()));
		return m && m.year === year && m.guid === guid ? m : null;
	} catch {
		return null;
	}
}

/** Signed URLs (one hour) for every file in the manifest, keyed by file name. */
export async function signFiles(
	client: SupabaseClient<Database>,
	manifest: WrappedManifest
): Promise<Map<string, string>> {
	const paths = manifest.files.map((f) => `${manifest.year}/${manifest.guid}/${f.name}`);
	const { data, error } = await client.storage.from(WRAPPED_BUCKET).createSignedUrls(paths, 3600);
	if (error) return new Map();
	return new Map(
		data.flatMap((d) =>
			d.path && d.signedUrl && !d.error ? [[d.path.split('/').pop()!, d.signedUrl]] : []
		)
	);
}
