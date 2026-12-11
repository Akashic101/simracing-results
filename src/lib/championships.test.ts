import { describe, expect, it } from 'vitest';
import { fmt, isSteamId, pointsTable, scoringRules } from './championships.ts';

describe('pointsTable', () => {
	it('lists short tables in full', () => {
		expect(pointsTable([25, 18, 15, 12, 10, 8, 6, 4, 2, 1])).toBe(
			'25 · 18 · 15 · 12 · 10 · 8 · 6 · 4 · 2 · 1'
		);
	});
	it('collapses a long tail of equal points', () => {
		expect(pointsTable([15, 11, 8, 6, 5, 4, 3, 2, 1, 1, 1, 1, 1])).toBe(
			'15 · 11 · 8 · 6 · 5 · 4 · 3 · 2 · 1 … down to P13'
		);
	});
});

describe('scoringRules', () => {
	const base = { points: [25, 18, 15], fastestLap: 0, pole: 0, secondRace: 1, minRaceTime: 0 };

	it('describes the plain case in one line', () => {
		expect(scoringRules(base, { dropWorst: 0, multipliers: [1, 1] })).toEqual([
			'Points for P1 to P3: 25 · 18 · 15'
		]);
	});

	it('describes every extra', () => {
		expect(
			scoringRules(
				{ ...base, fastestLap: 1, pole: 2, secondRace: 0.5, minRaceTime: 75 },
				{ dropWorst: 2, multipliers: [1, 2, 0, 1] }
			)
		).toEqual([
			'Points for P1 to P3: 25 · 18 · 15',
			'The second race of a round scores ×0.5',
			'+1 point for the fastest lap of a race',
			'+2 points for pole position',
			"Score only with at least 75% of the winner's race time",
			'One round scores more (marked ×2)',
			'One round doesn’t count for points',
			'Each driver’s 2 worst rounds are dropped'
		]);
	});
});

describe('helpers', () => {
	it('formats points', () => {
		expect(fmt(12)).toBe('12');
		expect(fmt(12.5)).toBe('12.5');
		expect(fmt(1 / 3)).toBe('0.33');
	});
	it('tells Steam ids from shared cars', () => {
		expect(isSteamId('76561198080371226')).toBe(true);
		expect(isSteamId('76561198066629376;76561198297621067')).toBe(false);
	});
});
