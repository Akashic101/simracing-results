import { describe, expect, it } from 'vitest';
import { nation } from './nations.ts';

describe('nation', () => {
	it('maps ISO alpha-3 codes', () => {
		expect(nation('DEU')).toEqual({ flag: 'de', name: 'Germany' });
		expect(nation('GBR')).toEqual({ flag: 'gb', name: 'United Kingdom' });
		expect(nation('fin')).toEqual({ flag: 'fi', name: 'Finland' });
		expect(nation('VGB')?.flag).toBe('vg');
	});

	it('knows the home nations', () => {
		expect(nation('ENG')).toEqual({ flag: 'gb-eng', name: 'England' });
		expect(nation('SCT')).toEqual({ flag: 'gb-sct', name: 'Scotland' });
		expect(nation('WLS')).toEqual({ flag: 'gb-wls', name: 'Wales' });
	});

	it('accepts a stray alpha-2 code', () => {
		expect(nation('PT')).toEqual({ flag: 'pt', name: 'Portugal' });
	});

	it('gives no flag for codes that are not countries', () => {
		for (const code of ['PLA', 'OTH', 'WOR', '777', '', '  ', null, undefined])
			expect(nation(code)).toBeNull();
	});
});
