import { describe, expect, it } from 'vitest';
import { shortTime, weekdayName, zoneLabel } from './calendar';

describe('calendar helpers', () => {
	it('names ISO weekdays', () => {
		expect(weekdayName(1)).toBe('Monday');
		expect(weekdayName(7)).toBe('Sunday');
		expect(weekdayName(0)).toBe('');
	});
	it('shortens times and zones', () => {
		expect(shortTime('21:00:00')).toBe('21:00');
		expect(shortTime(null)).toBe('');
		expect(zoneLabel('Europe/Berlin')).toBe('Berlin');
		expect(zoneLabel('America/New_York')).toBe('New York');
	});
});
