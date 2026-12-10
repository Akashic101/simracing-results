import { describe, expect, it } from 'vitest';
import { licence, licenceNote, rankLabel, safetyColour } from './ratings.ts';

describe('licenceNote', () => {
	it('says how far the next licence is', () => {
		expect(licenceNote('Bronze', 1557)).toBe('Bronze from 1500 ELO · Silver at 1575, 18 to go');
		expect(licenceNote('Silver', 1644)).toBe('Silver from 1575 ELO · Gold at 1675, 31 to go');
		expect(licenceNote('Rookie', 1261)).toBe('Rookie below 1500 ELO · Bronze at 1500, 239 to go');
	});

	it('marks the top licence', () => {
		expect(licenceNote('Gold', 1792)).toBe('Gold from 1675 ELO · highest licence');
	});

	it('never says 0 or negative to go', () => {
		expect(licenceNote('Bronze', 1580)).toBe('Bronze from 1500 ELO · Silver at 1575, 1 to go');
	});

	it('is empty for an unknown licence', () => {
		expect(licenceNote('Platinum', 2000)).toBe('');
	});
});

describe('rankLabel', () => {
	it('shows rank, field and top percent', () => {
		expect(rankLabel(24, 90, 77)).toEqual({ rank: '#24', of: 'of 90 rated', top: 'top 23%' });
		expect(rankLabel(1, 90, 100)).toMatchObject({ top: 'top 1%' });
	});

	it('never shows a rank beyond the field', () => {
		expect(rankLabel(92, 90, 0)).toMatchObject({ of: 'of 92 rated', top: 'top 100%' });
	});

	it('is null without a rank', () => {
		expect(rankLabel(null, 90, 50)).toBeNull();
	});
});

describe('colours', () => {
	it('looks up licences and safety ratings', () => {
		expect(licence('Gold')?.colour).toBe('#e3b341');
		expect(licence(null)).toBeNull();
		expect(safetyColour('S')).toBe('#10b981');
		expect(safetyColour('X')).toBeNull();
	});
});
