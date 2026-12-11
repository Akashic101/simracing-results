import { error } from '@sveltejs/kit';
import { adminClient, displayName } from '#lib/server/auth.ts';
import { ICON_TYPES } from '#lib/admin-achievements.ts';

// Helpers for the admin pages. hooks.server.ts has already checked the Mod role for every
// /admin request, so these only do the writing.

/** The service-role client the admin pages write with. */
export function writer() {
	const db = adminClient();
	if (!db) error(503, 'SUPABASE_SERVICE_ROLE_KEY is not set, so the admin pages cannot save.');
	return db;
}

/** The mod's name, kept with what they changed. */
export async function modName(locals: App.Locals): Promise<string | null> {
	const session = await locals.session();
	return session ? displayName(session.user, session.account) : null;
}

/**
 * Uploads an achievement icon (already checked with iconProblem) and returns its public URL.
 * The ?v= part makes browsers and the CDN load the new picture after a change.
 */
export async function uploadIcon(key: string, file: File): Promise<string> {
	const db = writer();
	const ext = ICON_TYPES[file.type as keyof typeof ICON_TYPES];
	const path = `${key}.${ext}`;
	const { error: err } = await db.storage
		.from('achievements')
		.upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: true });
	if (err) throw new Error(`Uploading the icon failed: ${err.message}`);
	const { data } = db.storage.from('achievements').getPublicUrl(path);
	return `${data.publicUrl}?v=${Date.now().toString(36)}`;
}
