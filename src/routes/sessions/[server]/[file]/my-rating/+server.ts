import { json } from '@sveltejs/kit';
import { myRatingState, raceForRating } from '#lib/server/race-ratings.ts';
import type { RequestHandler } from './$types';

/**
 * The visitor's own rating of this race, and whether they may rate it. Race pages are the same
 * for everyone, so the rating box asks here from the browser; never cached.
 */
export const GET: RequestHandler = async ({ params, locals, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	return json(myRatingState(await raceForRating(locals, params.server, params.file)));
};
