import { describe, expect, it } from 'vitest';
import { lapTime, prettyName, raceTime, sessionLabel } from './format';

describe('format', () => {
	it('formats lap times', () => {
		expect(lapTime(116155)).toBe('1:56.155');
		expect(lapTime(59001)).toBe('59.001');
		expect(lapTime(60_000)).toBe('1:00.000');
		expect(lapTime(null)).toBe('–');
		expect(lapTime(0)).toBe('–');
	});

	it('formats race times over an hour', () => {
		expect(raceTime(1533215)).toBe('25:33.215');
		expect(raceTime(3_723_456)).toBe('1:02:03.456');
	});

	it('prettifies content ids', () => {
		expect(prettyName('ks_vallelunga')).toBe('Vallelunga');
		expect(prettyName('fw_audi_rs3_tcr_2024')).toBe('Audi RS3 TCR 2024');
		expect(prettyName('vilareal')).toBe('Vilareal');
	});

	it('labels sessions', () => {
		expect(sessionLabel('PRACTICE', 'time-attack')).toBe('Time attack');
		expect(sessionLabel('QUALIFY')).toBe('Qualifying');
	});
});
