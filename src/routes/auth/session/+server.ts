import { json } from '@sveltejs/kit';
import { displayName } from '#lib/server/auth.ts';
import { isModOrFalse } from '#lib/server/mods.ts';
import type { SessionInfo } from '#lib/session.ts';
import type { RequestHandler } from './$types';

/**
 * Who is signed in, for the header. Pages are cached as the same page for everyone,
 * so this is fetched by the browser and never cached.
 */
export const GET: RequestHandler = async ({ locals, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const session = await locals.session();
	if (!session) return json({ signedIn: false } satisfies SessionInfo);
	const { user, account } = session;
	return json({
		signedIn: true,
		name: displayName(user, account),
		avatarUrl: account?.discord_avatar_url ?? null,
		steamGuid: account?.steam_guid ?? null,
		mod: await isModOrFalse(session)
	} satisfies SessionInfo);
};
