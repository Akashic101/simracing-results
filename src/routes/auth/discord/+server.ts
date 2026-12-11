import { error, redirect } from '@sveltejs/kit';
import { SUPABASE_URL } from '$app/env/private';
import { safeNext } from '#lib/server/steam.ts';
import type { RequestHandler } from './$types';

/** Starts signing in with Discord. A POST, so other sites can't sign visitors in. */
export const POST: RequestHandler = async ({ url, request, locals }) => {
	const form = await request.formData().catch(() => null);
	const raw = form?.get('next');
	const next = safeNext(typeof raw === 'string' ? raw : null);
	const callback = new URL('/auth/callback', url.origin);
	callback.searchParams.set('next', next);

	const { data, error: err } = await locals.supabase.auth.signInWithOAuth({
		provider: 'discord',
		options: { redirectTo: callback.toString(), skipBrowserRedirect: true }
	});
	if (err || !data.url)
		error(503, `Signing in with Discord isn't available right now (${err?.message ?? 'no URL'})`);
	// Supabase Auth sends the browser on to Discord.
	redirect(303, data.url, { external: [new URL(SUPABASE_URL).origin] });
};
