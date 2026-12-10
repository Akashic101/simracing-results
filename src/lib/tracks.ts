import { getContext, setContext } from 'svelte';

export interface TrackInfo {
	track_name: string;
	track_config: string;
	name: string;
	year: number | null;
	decade: boolean;
	layout: string | null;
}

/** 1967 -> "1967", 1960 + decade -> "1960s" */
export function yearLabel(year: number | null | undefined, decade?: boolean | null): string {
	if (year === null || year === undefined) return '';
	return decade ? `${year}s` : String(year);
}

/** Looks up readable names for track folder + layout combinations. */
export class TrackNames {
	#byKey = new Map<string, TrackInfo>();
	#byTrack = new Map<string, TrackInfo>();

	constructor(rows: TrackInfo[]) {
		for (const r of rows) {
			this.#byKey.set(`${r.track_name}|${r.track_config}`, r);
			const first = this.#byTrack.get(r.track_name);
			if (!first || r.track_config === '') this.#byTrack.set(r.track_name, r);
		}
	}

	/** Info for a layout; falls back to the folder names when the track is not known yet. */
	get(track: string, config: string | null = ''): TrackInfo {
		return (
			this.#byKey.get(`${track}|${config ?? ''}`) ?? {
				track_name: track,
				track_config: config ?? '',
				name: this.#byTrack.get(track)?.name ?? track,
				year: this.#byTrack.get(track)?.year ?? null,
				decade: this.#byTrack.get(track)?.decade ?? false,
				layout: config || null
			}
		);
	}

	/** "Nürburgring 1967 · Südschleife" */
	label(track: string, config: string | null = ''): string {
		const info = this.get(track, config);
		const name = [info.name, yearLabel(info.year, info.decade)].filter(Boolean).join(' ');
		return info.layout ? `${name} · ${info.layout}` : name;
	}

	/** Circuit name and year without the layout, for a track folder. */
	circuit(track: string): string {
		const info = this.#byTrack.get(track);
		if (!info) return track;
		return [info.name, yearLabel(info.year, info.decade)].filter(Boolean).join(' ');
	}
}

const KEY = Symbol('track-names');

export function setTrackNames(names: () => TrackNames) {
	setContext(KEY, names);
}

/** Returns a getter, so components see updates after navigation. */
export function getTrackNames(): () => TrackNames {
	return getContext<() => TrackNames>(KEY);
}
