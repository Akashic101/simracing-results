import { describe, expect, it } from 'vitest';
import { achievementTiles, shareLabel, showcase, type Achievement } from './achievements.ts';

const a = (key: string, sort_order: number, extra: Partial<Achievement> = {}): Achievement => ({
	key,
	name: key.toUpperCase(),
	description: `about ${key}`,
	level: 1,
	hidden: false,
	icon_url: `https://x/${key}.webp`,
	sort_order,
	...extra
});

const all = [
	a('races_10', 1),
	a('wins_1', 2, { level: 2 }),
	a('rewind', 3, { hidden: true }),
	a('secret_done', 4, { hidden: true, level: 4 }),
	a('podium_5', 5, { level: 3 })
];
const shares = new Map([
	['races_10', 90],
	['wins_1', 40],
	['rewind', 0],
	['secret_done', 2],
	['podium_5', 40]
]);
const unlocks = [
	{ achievement_key: 'races_10', unlocked_at: '2024-01-01T00:00:00Z' },
	{ achievement_key: 'wins_1', unlocked_at: '2024-02-01T00:00:00Z' },
	{ achievement_key: 'secret_done', unlocked_at: '2024-03-01T00:00:00Z' },
	{ achievement_key: 'podium_5', unlocked_at: '2024-04-01T00:00:00Z' }
];

describe('achievementTiles', () => {
	const tiles = achievementTiles(all, unlocks, shares);

	it('keeps the order and marks unlocks', () => {
		expect(tiles.map((t) => t.key)).toEqual([
			'races_10',
			'wins_1',
			'rewind',
			'secret_done',
			'podium_5'
		]);
		expect(tiles.filter((t) => t.unlocked).map((t) => t.key)).toEqual([
			'races_10',
			'wins_1',
			'secret_done',
			'podium_5'
		]);
		expect(tiles[0]?.unlockedAt).toBe('2024-01-01T00:00:00Z');
	});

	it('keeps locked hidden achievements secret, but shows unlocked ones', () => {
		const rewind = tiles.find((t) => t.key === 'rewind')!;
		expect(rewind).toMatchObject({ secret: true, name: 'Secret achievement', icon: null });
		expect(rewind.description).not.toContain('rewind');
		expect(tiles.find((t) => t.key === 'secret_done')).toMatchObject({
			secret: false,
			name: 'SECRET_DONE'
		});
	});
});

describe('showcase', () => {
	const tiles = achievementTiles(all, unlocks, shares);

	it('fills with the rarest unlocked, hardest first on a tie', () => {
		expect(showcase(tiles).map((t) => t.key)).toEqual([
			'secret_done',
			'podium_5',
			'wins_1',
			'races_10'
		]);
	});

	it('puts the driver’s picks first, in their order, skipping locked and repeated ones', () => {
		expect(showcase(tiles, ['races_10', 'rewind', 'races_10', 'wins_1']).map((t) => t.key)).toEqual(
			['races_10', 'wins_1', 'secret_done', 'podium_5']
		);
	});

	it('shows at most five', () => {
		const many = Array.from({ length: 8 }, (_, i) => a(`k${i}`, i));
		const t = achievementTiles(
			many,
			many.map((m) => ({ achievement_key: m.key, unlocked_at: '2024-01-01T00:00:00Z' })),
			new Map()
		);
		expect(showcase(t)).toHaveLength(5);
	});
});

describe('shareLabel', () => {
	it('rounds sensibly', () => {
		expect(shareLabel(3.46)).toBe('3.5%');
		expect(shareLabel(42.6)).toBe('43%');
		expect(shareLabel(100)).toBe('100%');
		expect(shareLabel(0.4)).toBe('<1%');
		expect(shareLabel(0)).toBe('0%');
		expect(shareLabel(null)).toBe('–');
	});
});
