import { fetchAll, must, servers } from '#lib/server/queries.ts';
import { supabase } from '#lib/server/supabase.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [catalog, driven, serverList] = await Promise.all([
		// Every layout installed on a server, with usage where it has been driven.
		fetchAll((from, to) =>
			supabase
				.from('track_catalog')
				.select(
					'track_name, track_config, name, track_title, circuit, circuit_year, decade, layout, year, country, length_m, pitboxes, is_mod, preview_url, server_ids, sessions, races, laps, last_date'
				)
				.order('track_name')
				.order('track_config')
				.range(from, to)
		),
		// Layouts that were driven but are no longer installed anywhere.
		supabase
			.from('tracks')
			.select(
				'track_name, track_config, name, year, decade, layout, sessions, races, laps, last_date, server_ids'
			),
		servers()
	]);

	const installed = new Set(catalog.map((t) => `${t.track_name}|${t.track_config}`));
	const tracks = [
		...catalog.map((t) => ({
			track_name: t.track_name ?? '',
			track_config: t.track_config ?? '',
			name: t.circuit ?? t.track_title ?? t.track_name ?? '',
			year: t.circuit_year ?? t.year,
			decade: t.decade ?? false,
			// Readable layout from track_info; otherwise the layout's own name if it has one.
			layout: t.layout ?? (t.track_config ? (t.name ?? t.track_config) : null),
			country: t.country,
			length_m: t.length_m,
			pitboxes: t.pitboxes,
			is_mod: t.is_mod ?? true,
			preview_url: t.preview_url,
			server_ids: t.server_ids ?? [],
			sessions: t.sessions ?? 0,
			races: t.races ?? 0,
			laps: t.laps ?? 0,
			last_date: t.last_date,
			installed: true
		})),
		...must(driven)
			.filter((t) => !installed.has(`${t.track_name}|${t.track_config}`))
			.map((t) => ({
				track_name: t.track_name ?? '',
				track_config: t.track_config ?? '',
				name: t.name ?? t.track_name ?? '',
				year: t.year,
				decade: t.decade ?? false,
				layout: t.layout,
				country: null,
				length_m: null,
				pitboxes: null,
				is_mod: true,
				preview_url: null,
				server_ids: t.server_ids ?? [],
				sessions: t.sessions ?? 0,
				races: t.races ?? 0,
				laps: t.laps ?? 0,
				last_date: t.last_date,
				installed: false
			}))
	];
	return {
		tracks,
		servers: serverList.map((s) => ({ id: s.id, slug: s.slug, name: s.name }))
	};
};
