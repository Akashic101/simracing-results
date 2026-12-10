import { describe, expect, it } from 'vitest';
import { teamKey } from './teams';

describe('teamKey', () => {
	it('normalises case and spacing', () => {
		expect(teamKey('  Apex  Velocity ')).toBe('apex velocity');
		expect(teamKey('Andersson Brothers')).toBe(teamKey('andersson brothers'));
	});
	it('treats placeholders as no team', () => {
		expect(teamKey('Privateer')).toBeNull();
		expect(teamKey('TBA')).toBeNull();
		expect(teamKey('')).toBeNull();
		expect(teamKey(null)).toBeNull();
	});
});
