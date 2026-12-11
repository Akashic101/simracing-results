import { describe, expect, it } from 'vitest';
import { careerSummary, meetings, seasons, topCounts, type RaceResult } from './career';

const r = (
	sessionId: number,
	date: string,
	position: number,
	grid: number | null,
	classified = true
): RaceResult => ({
	sessionId,
	date,
	position,
	grid,
	classified
});

describe('careerSummary', () => {
	it('counts wins and podiums only when classified', () => {
		const s = careerSummary([
			r(1, '2026-01-01', 1, 3),
			r(2, '2026-01-02', 3, 2),
			r(3, '2026-01-03', 1, 1, false)
		]);
		expect(s).toMatchObject({ races: 3, classified: 2, wins: 1, podiums: 2 });
		expect(s.avgFinish).toBe(2);
		expect(s.placesGained).toBe(0.5); // (3-1 + 2-3) / 2
	});
	it('returns nulls without classified races', () => {
		expect(careerSummary([])).toMatchObject({ races: 0, avgFinish: null, placesGained: null });
	});
	it('ignores unknown grids for places gained', () => {
		expect(
			careerSummary([r(1, '2026-01-01', 2, null), r(2, '2026-01-01', 2, 0)]).placesGained
		).toBeNull();
	});
});

describe('seasons', () => {
	it('groups by year, newest first', () => {
		const s = seasons([
			r(1, '2025-12-31T23:00:00Z', 1, 1),
			r(2, '2026-01-01T10:00:00Z', 2, 1),
			r(3, '2026-03-01', 5, 1)
		]);
		expect(s).toEqual([
			{ year: 2026, races: 2, wins: 0, podiums: 1 },
			{ year: 2025, races: 1, wins: 1, podiums: 1 }
		]);
	});
});

describe('topCounts', () => {
	it('orders by count and limits', () => {
		expect(topCounts(['a', 'b', 'b', 'c', 'c', 'c'], 2)).toEqual([
			{ key: 'c', count: 3 },
			{ key: 'b', count: 2 }
		]);
	});
});

describe('meetings', () => {
	it('pairs shared races and decides who was ahead', () => {
		const a = [
			r(1, '2026-01-01', 2, 1),
			r(2, '2026-01-02', 1, 1),
			r(3, '2026-01-03', 4, 1, false),
			r(9, '2026-01-09', 1, 1)
		];
		const b = [r(1, '2026-01-01', 1, 1), r(2, '2026-01-02', 5, 1), r(3, '2026-01-03', 2, 1)];
		const m = meetings(a, b);
		expect(m.map((x) => [x.a.sessionId, x.ahead])).toEqual([
			[3, null],
			[2, 'a'],
			[1, 'b']
		]);
	});
});
