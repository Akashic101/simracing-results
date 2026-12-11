import type { MyRatingState, RatingInput } from '#lib/race-ratings.ts';

type Race =
	| { state: 'signed-out' | 'no-steam' | 'not-raced' | 'not-found'; message: string }
	| {
			state: 'can-rate';
			session_id: number;
			driver_guid: string;
			user_id: string;
			cars: string[];
			existing: (RatingInput & { updated_at: string }) | null;
	  };

/**
 * Whether the signed-in visitor may rate this race: they need a linked Steam account with a
 * result in it. Also returns the cars they drove and their rating so far.
 * The database checks the same again when saving (race_ratings policies).
 */
export async function raceForRating(
	locals: App.Locals,
	server: string,
	file: string
): Promise<Race> {
	const session = await locals.session();
	if (!session) return { state: 'signed-out', message: 'Sign in to rate this race.' };
	const guid = session.account?.steam_guid;
	if (!guid) return { state: 'no-steam', message: 'Link your Steam account to rate races.' };

	const db = locals.supabase;
	const { data: race } = await db
		.from('sessions')
		.select('id, type, duplicate_of, server:servers!inner(slug)')
		.eq('server.slug', server)
		.eq('file_name', file)
		.maybeSingle();
	if (!race || race.type !== 'RACE' || race.duplicate_of !== null)
		return { state: 'not-found', message: 'Only races can be rated.' };

	const [results, mine] = await Promise.all([
		db.from('results').select('car_model').eq('session_id', race.id).eq('driver_guid', guid),
		db
			.from('race_ratings')
			.select(
				'car_model, car_fun, car_quality, track_fun, track_quality, clean_racing, comment, public, updated_at'
			)
			.eq('session_id', race.id)
			.eq('driver_guid', guid)
			.maybeSingle()
	]);
	const cars = [...new Set((results.data ?? []).map((r) => r.car_model).filter((c) => c !== null))];
	if (!cars.length)
		return { state: 'not-raced', message: 'Only drivers who took part can rate this race.' };

	return {
		state: 'can-rate',
		session_id: race.id,
		driver_guid: guid,
		user_id: session.user.id,
		cars,
		existing: mine.data ?? null
	};
}

export function myRatingState(race: Race): MyRatingState {
	if (race.state === 'can-rate')
		return { state: 'can-rate', cars: race.cars, rating: race.existing };
	if (race.state === 'not-found') return { state: 'not-raced' };
	return { state: race.state };
}
