import type { Handle } from '@sveltejs/kit/hooks';
import { accountFor, currentUser, userClient } from '#lib/server/auth.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const supabase = userClient(event.cookies);
	event.locals.supabase = supabase;

	// Only routes that ask pay for the check with Supabase Auth; public pages never do.
	let session: Promise<App.Session | null> | undefined;
	event.locals.session = () =>
		(session ??= currentUser(supabase, event.cookies).then(async (user) =>
			user ? { user, account: await accountFor(supabase, user.id) } : null
		));

	const response = await resolve(event, {
		filterSerializedResponseHeaders: (name) =>
			name === 'content-range' || name === 'x-supabase-api-version'
	});

	// Pages are cached as the same page for everyone. A response that sets or clears a
	// session cookie belongs to one visitor, so it must never be cached.
	if (response.headers.getSetCookie().some((c) => c.startsWith('sb-'))) {
		response.headers.set('cache-control', 'private, no-store');
	}
	return response;
};
