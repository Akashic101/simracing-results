/** Career numbers from a driver's race results. Pure functions, shared by profile and compare. */

export interface RaceResult {
	sessionId: number;
	date: string;
	position: number;
	grid: number | null;
	classified: boolean;
}

export interface CareerSummary {
	races: number;
	classified: number;
	wins: number;
	podiums: number;
	/** Average finishing position in classified races. */
	avgFinish: number | null;
	/** Average places gained from grid to finish (negative: lost), where the grid is known. */
	placesGained: number | null;
}

export function careerSummary(races: RaceResult[]): CareerSummary {
	const done = races.filter((r) => r.classified);
	const withGrid = done.filter((r) => r.grid !== null && r.grid > 0);
	return {
		races: races.length,
		classified: done.length,
		wins: done.filter((r) => r.position === 1).length,
		podiums: done.filter((r) => r.position <= 3).length,
		avgFinish: done.length ? done.reduce((s, r) => s + r.position, 0) / done.length : null,
		placesGained: withGrid.length
			? withGrid.reduce((s, r) => s + (r.grid! - r.position), 0) / withGrid.length
			: null
	};
}

export interface Season {
	year: number;
	races: number;
	wins: number;
	podiums: number;
}

/** One row per calendar year (UTC), newest first. */
export function seasons(races: RaceResult[]): Season[] {
	const byYear = new Map<number, Season>();
	for (const r of races) {
		const year = new Date(r.date).getUTCFullYear();
		const s = byYear.get(year) ?? { year, races: 0, wins: 0, podiums: 0 };
		s.races++;
		if (r.classified && r.position === 1) s.wins++;
		if (r.classified && r.position <= 3) s.podiums++;
		byYear.set(year, s);
	}
	return [...byYear.values()].sort((a, b) => b.year - a.year);
}

/** The most frequent values, most frequent first (ties keep first-seen order). */
export function topCounts(values: string[], n: number): { key: string; count: number }[] {
	const counts = new Map<string, number>();
	for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
	return [...counts.entries()]
		.map(([key, count]) => ({ key, count }))
		.sort((a, b) => b.count - a.count)
		.slice(0, n);
}

export interface Meeting<R extends RaceResult = RaceResult> {
	a: R;
	b: R;
	/** 'a' or 'b' finished ahead; null when one of them wasn't classified. */
	ahead: 'a' | 'b' | null;
}

/** Races both drivers took part in, newest first. */
export function meetings<R extends RaceResult>(a: R[], b: R[]): Meeting<R>[] {
	const bBySession = new Map(b.map((r) => [r.sessionId, r]));
	const out: Meeting<R>[] = [];
	for (const ra of a) {
		const rb = bBySession.get(ra.sessionId);
		if (!rb) continue;
		const ahead = ra.classified && rb.classified ? (ra.position < rb.position ? 'a' : 'b') : null;
		out.push({ a: ra, b: rb, ahead });
	}
	return out.sort((x, y) => y.a.date.localeCompare(x.a.date));
}
