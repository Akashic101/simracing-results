import { describe, expect, it } from 'vitest';
import { parseRatingForm, summarize, type PublicRating } from './race-ratings.ts';

const rating = (over: Partial<PublicRating>): PublicRating => ({
	public: true,
	driver_guid: '76561198000000001',
	driver_name: 'One',
	car_model: 'ks_porsche',
	car_fun: 8,
	car_quality: 8,
	track_fun: 8,
	track_quality: 8,
	clean_racing: 8,
	comment: null,
	updated_at: '2026-12-11T20:00:00Z',
	...over
});

describe('summarize', () => {
	it('averages every rating, but splits cars by public ratings only', () => {
		const s = summarize([
			rating({ car_fun: 10, clean_racing: 6 }),
			rating({ driver_guid: '2', car_model: 'ks_ferrari', car_fun: 7 }),
			rating({ public: false, driver_guid: null, car_model: null, car_fun: 4, clean_racing: 10 })
		]);
		expect(s?.count).toBe(3);
		expect(s?.averages.car_fun).toBe(7);
		expect(s?.averages.clean_racing).toBe(8);
		expect(s?.overall).toBe(7.8);
		expect(s?.cars.map((c) => [c.car_model, c.car_fun])).toEqual([
			['ks_ferrari', 7],
			['ks_porsche', 10]
		]);
	});

	it('is null without ratings', () => {
		expect(summarize([])).toBeNull();
	});
});

describe('parseRatingForm', () => {
	const fill = (fields: Record<string, string>) => {
		const f = new FormData();
		for (const [k, v] of Object.entries(fields)) f.set(k, v);
		return f;
	};
	const scores = {
		car_fun: '9',
		car_quality: '7',
		track_fun: '10',
		track_quality: '6',
		clean_racing: '8'
	};

	it('reads a full rating', () => {
		const p = parseRatingForm(
			fill({ ...scores, car_model: 'ks_porsche', comment: '  Great race!\r\nGG  ', public: 'on' }),
			['ks_porsche']
		);
		expect(p).toEqual({
			ok: true,
			value: {
				car_fun: 9,
				car_quality: 7,
				track_fun: 10,
				track_quality: 6,
				clean_racing: 8,
				car_model: 'ks_porsche',
				comment: 'Great race!\nGG',
				public: true
			}
		});
	});

	it('is private when the box is unticked and has no comment when empty', () => {
		const p = parseRatingForm(fill({ ...scores, car_model: 'ks_porsche', comment: ' ' }), [
			'ks_porsche'
		]);
		expect(p.ok && [p.value.public, p.value.comment]).toEqual([false, null]);
	});

	it('only accepts the driver’s own cars and scores 1–10', () => {
		const p = parseRatingForm(
			fill({ ...scores, car_fun: '11', track_fun: '0', car_model: 'ks_ferrari' }),
			['ks_porsche']
		);
		expect(p.ok).toBe(false);
		if (!p.ok) expect(Object.keys(p.errors).sort()).toEqual(['car_fun', 'car_model', 'track_fun']);
	});
});
