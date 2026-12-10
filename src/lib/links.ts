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

/** The results (sessions) list. */
export function resultsHref(params: Params = {}): ResolvedPathname {
	return resolve(`/results${query(params)}` as `/results?${string}`);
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

export function carsHref(params: Params = {}): ResolvedPathname {
	return resolve(`/cars${query(params)}` as `/cars?${string}`);
}

/** `model` is the car's folder name, e.g. ks_porsche_911_gt3_r_2016. */
export function carHref(model: string): ResolvedPathname {
	return resolve('/cars/[model]', { model });
}

export function eventsHref(): ResolvedPathname {
	return resolve('/events');
}

export function championshipHref(slug: string): ResolvedPathname {
	return resolve('/events/[slug]', { slug });
}

export function supportHref(): ResolvedPathname {
	return resolve('/support');
}

/** Head-to-head page; `a` and `b` are Steam GUIDs. */
export function compareHref(a?: string | null, b?: string | null): ResolvedPathname {
	return resolve(`/compare${query({ a, b })}` as `/compare?${string}`);
}

/** Sign-in state, Discord and the Steam link. */
export function accountHref(params: Params = {}): ResolvedPathname {
	return resolve(`/account${query(params)}` as `/account?${string}`);
}
