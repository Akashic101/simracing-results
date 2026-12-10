import { describe, expect, it } from 'vitest';
import { byName, fold, initial } from './names';

describe('names', () => {
	it('finds the A–Z initial', () => {
		expect(initial('andrew')).toBe('A');
		expect(initial('Émile')).toBe('E');
		expect(initial('  Zed')).toBe('Z');
		expect(initial('42 Racing')).toBe('#');
		expect(initial('')).toBe('#');
	});
	it('folds accents and case', () => {
		expect(fold('José Ñúñez')).toBe('jose nunez');
	});
	it('sorts case-insensitively', () => {
		expect(['bob', 'Alice', 'ánna'].sort(byName)).toEqual(['Alice', 'ánna', 'bob']);
	});
});
