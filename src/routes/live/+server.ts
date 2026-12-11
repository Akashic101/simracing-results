import { json } from '@sveltejs/kit';
import { liveServers } from '#lib/server/live.ts';
import type { RequestHandler } from './$types';

/** What's on the servers right now (the home page asks every minute). Cached briefly. */
export const GET: RequestHandler = async ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'public, max-age=20, s-maxage=30' });
	return json(await liveServers());
};
