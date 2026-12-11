import { resolve } from '$app/paths';
import type { SessionInfo } from '#lib/session.ts';

let pending: Promise<SessionInfo> | undefined;

/**
 * Who is signed in, asked by the browser: pages are cached as the same page for everyone,
 * so they can't say it themselves. Asked once per page load; signing in or out reloads the page.
 */
export function clientSession(): Promise<SessionInfo> {
	pending ??= fetch(resolve('/auth/session'), { cache: 'no-store' })
		.then((r) => (r.ok ? (r.json() as Promise<SessionInfo>) : { signedIn: false as const }))
		.catch(() => ({ signedIn: false as const }));
	return pending;
}
