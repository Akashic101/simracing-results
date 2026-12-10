import { error } from '@sveltejs/kit';
import type { TrackInfo } from '#lib/tracks.ts';
import { supabase } from './supabase';

type Response = { data: unknown; error: { message: string } | null };

/** Throws a 500 with the Supabase message when a query failed, otherwise returns its data. */
export function must<R extends Response>(res: R): Extract<R, { error: null }>['data'] {
	if (res.error) error(500, res.error.message);
	return res.data;
}

export async function servers() {
	return must(
		await supabase
			.from('servers')
			.select('id, slug, name, base_url, remote_title, last_scraped_at, last_scrape_error')
			.order('sort_order')
	);
}

export type ServerInfo = Awaited<ReturnType<typeof servers>>[number];

/** Fetches every row of a query in pages (PostgREST returns at most 1000 rows per request). */
export async function fetchAll<T>(
	query: (
		from: number,
		to: number
	) => PromiseLike<{ data: T[]; error: null } | { data: null; error: { message: string } }>,
	pageSize = 1000
): Promise<T[]> {
	const rows: T[] = [];
	for (let from = 0; ; from += pageSize) {
		const res = await query(from, from + pageSize - 1);
		if (res.error) error(500, res.error.message);
		const page = res.data;
		rows.push(...page);
		if (page.length < pageSize) return rows;
	}
}

let trackCache: { at: number; rows: TrackInfo[] } | null = null;
const TRACK_CACHE_MS = 5 * 60_000;

/** Readable names, years and layouts of all tracks (cached for 5 minutes). */
export async function trackInfo(): Promise<TrackInfo[]> {
	if (trackCache && Date.now() - trackCache.at < TRACK_CACHE_MS) return trackCache.rows;
	const rows = must(
		await supabase.from('track_info').select('track_name, track_config, name, year, decade, layout')
	);
	trackCache = { at: Date.now(), rows };
	return rows;
}

let carCache: { at: number; rows: [string, string][] } | null = null;

/** [model, name] of every catalogue car (cached for 5 minutes). */
export async function carNames(): Promise<[string, string][]> {
	if (carCache && Date.now() - carCache.at < TRACK_CACHE_MS) return carCache.rows;
	const rows = await fetchAll((from, to) =>
		supabase.from('content_cars').select('model, name').order('model').range(from, to)
	);
	carCache = { at: Date.now(), rows: rows.map((r) => [r.model, r.name]) };
	return carCache.rows;
}
