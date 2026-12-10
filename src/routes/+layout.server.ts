import { carNames, trackInfo } from '#lib/server/queries.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async () => {
	const [tracks, cars] = await Promise.all([trackInfo(), carNames()]);
	return { trackInfo: tracks, carNames: cars };
};
