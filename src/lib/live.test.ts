import { describe, expect, it } from 'vitest';
import { ordinal } from './corner.ts';
import { liveOrder, parseRaceControl, timeLeft, type LiveServer } from './live.ts';

const server = { slug: 'server-1', name: 'Syndicate Motorsports #1' };
const now = Date.parse('2026-12-11T20:00:00Z');

describe('parseRaceControl', () => {
	it('reads the session, track and connected drivers in running order', () => {
		const live = parseRaceControl(
			server,
			{
				SessionInfo: { Track: 'ks_brands_hatch', TrackConfig: 'indy', Type: 3, Time: 30, Laps: 0 },
				TrackInfo: { name: 'Brands Hatch - Indy' },
				SessionStartTime: '2026-12-11T19:50:00Z',
				ConnectedDrivers: {
					Drivers: {
						b: { CarInfo: { DriverName: 'Ben', CarName: 'Ginetta' } },
						a: { CarInfo: { DriverName: 'Anna', CarName: 'Ginetta' } },
						c: { CarInfo: { DriverName: ' ', CarName: '' } }
					},
					GUIDsInPositionalOrder: ['a', 'b']
				}
			},
			now
		);
		expect(live).toEqual({
			slug: 'server-1',
			name: 'Syndicate Motorsports #1',
			track: 'ks_brands_hatch',
			trackConfig: 'indy',
			trackName: 'Brands Hatch - Indy',
			session: 'Race',
			laps: null,
			endsAt: '2026-12-11T20:20:00.000Z',
			drivers: [
				{ name: 'Anna', car: 'Ginetta' },
				{ name: 'Ben', car: 'Ginetta' },
				{ name: 'Driver', car: null }
			]
		});
	});

	it('has no end time for races over laps or sessions already over', () => {
		const laps = parseRaceControl(server, { SessionInfo: { Type: 3, Laps: 12, Time: 0 } }, now);
		expect([laps.laps, laps.endsAt]).toEqual([12, null]);
		const over = parseRaceControl(
			server,
			{ SessionInfo: { Type: 1, Time: 10 }, SessionStartTime: '2026-12-11T19:00:00Z' },
			now
		);
		expect([over.session, over.endsAt]).toEqual(['Practice', null]);
		expect(parseRaceControl(server, { SessionInfo: { Type: 0, Name: 'Booking' } }).session).toBe(
			'Booking'
		);
	});
});

describe('liveOrder and timeLeft', () => {
	const s = (slug: string, drivers: number) =>
		({
			slug,
			name: slug,
			drivers: Array.from({ length: drivers }, () => ({ name: 'x', car: null }))
		}) as LiveServer;

	it('puts the busiest servers first', () => {
		expect(liveOrder([s('b', 0), s('a', 2), s('c', 5)]).map((x) => x.slug)).toEqual([
			'c',
			'a',
			'b'
		]);
	});

	it('says how long a session has left, but not for open practice that lasts days', () => {
		expect(timeLeft('2026-12-11T20:12:00Z', now)).toBe('12 min left');
		expect(timeLeft('2026-12-11T21:05:00Z', now)).toBe('1 h 5 min left');
		expect(timeLeft('2026-12-16T20:00:00Z', now)).toBeNull();
		expect(timeLeft(null, now)).toBeNull();
	});
});

describe('ordinal', () => {
	it('adds the right suffix', () => {
		expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111].map(ordinal)).toEqual([
			'1st',
			'2nd',
			'3rd',
			'4th',
			'11th',
			'12th',
			'13th',
			'21st',
			'22nd',
			'103rd',
			'111th'
		]);
	});
});
