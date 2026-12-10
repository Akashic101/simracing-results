import { resolve } from '$app/paths';
import type { ResolvedPathname } from '$app/types';

type Params = Record<string, string | number | null | undefined>;

/** `?a=1&b=2` without empty values, or '' when nothing is left. */
export function query(params: Params): string {
	const entries = Object.entries(params)
		.filter(([, v]) => v !== null && v !== undefined && v !== '')
		.map(([k, v]) => [k, String(v)]);
	return entries.length ? `?${new URLSearchParams(entries).toString()}` : '';
}

export function sessionsHref(params: Params = {}): ResolvedPathname {
	return resolve(`/${query(params)}` as `/?${string}`);
}

export function sessionHref(server: string, file: string): ResolvedPathname {
	return resolve('/sessions/[server]/[file]', { server, file });
}

export function driversHref(params: Params = {}): ResolvedPathname {
	return resolve(`/drivers${query(params)}` as `/drivers?${string}`);
}

export function driverHref(guid: string): ResolvedPathname {
	return resolve('/drivers/[guid]', { guid });
}

export function tracksHref(params: Params = {}): ResolvedPathname {
	return resolve(`/tracks${query(params)}` as `/tracks?${string}`);
}

export function trackHref(track: string, params: Params = {}): ResolvedPathname {
	return resolve(`/tracks/[track]${query(params)}` as `/tracks/[track]?${string}`, { track });
}

export function serversHref(): ResolvedPathname {
	return resolve('/servers');
}

export function teamsHref(params: Params = {}): ResolvedPathname {
	return resolve(`/teams${query(params)}` as `/teams?${string}`);
}

/** `key` is the normalised team name (public.team_key). */
export function teamHref(key: string): ResolvedPathname {
	return resolve('/teams/[team]', { team: key });
}

export function carsHref(params: Params = {}): ResolvedPathname {
	return resolve(`/cars${query(params)}` as `/cars?${string}`);
}

/** `model` is the car's folder name, e.g. ks_porsche_911_gt3_r_2016. */
export function carHref(model: string): ResolvedPathname {
	return resolve('/cars/[model]', { model });
}
