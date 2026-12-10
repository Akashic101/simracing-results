/** Achievements on a driver's profile: the full grid and the showcase. */

export interface Achievement {
	key: string;
	name: string;
	description: string;
	level: number;
	hidden: boolean;
	icon_url: string | null;
	sort_order: number;
}

export interface Unlock {
	achievement_key: string;
	unlocked_at: string;
}

export interface AchievementTile {
	key: string;
	name: string;
	description: string;
	level: number;
	icon: string | null;
	unlocked: boolean;
	unlockedAt: string | null;
	/** A hidden achievement this driver hasn't unlocked: name, text and icon stay secret. */
	secret: boolean;
	/** Percent of drivers who have it. */
	share: number | null;
}

export const SHOWCASE_SIZE = 5;

export function achievementTiles(
	all: Achievement[],
	unlocks: Unlock[],
	shares: Map<string, number>
): AchievementTile[] {
	const unlockedAt = new Map(unlocks.map((u) => [u.achievement_key, u.unlocked_at]));
	return [...all]
		.sort((a, b) => a.sort_order - b.sort_order || a.key.localeCompare(b.key))
		.map((a) => {
			const at = unlockedAt.get(a.key) ?? null;
			const secret = a.hidden && !at;
			return {
				key: a.key,
				name: secret ? 'Secret achievement' : a.name,
				description: secret ? 'Unlock it to find out.' : a.description,
				level: a.level,
				icon: secret ? null : a.icon_url,
				unlocked: !!at,
				unlockedAt: at,
				secret,
				share: shares.get(a.key) ?? null
			};
		});
}

/**
 * Up to five unlocked achievements for the top of the profile: the driver's own picks in their
 * order, filled up with their rarest ones (fewest drivers have it, then hardest level).
 */
export function showcase(tiles: AchievementTile[], pinned: string[] = []): AchievementTile[] {
	const unlocked = tiles.filter((t) => t.unlocked);
	const byKey = new Map(unlocked.map((t) => [t.key, t]));
	const picks = [...new Set(pinned)].map((k) => byKey.get(k)).filter((t) => !!t);
	const rest = unlocked
		.filter((t) => !picks.includes(t))
		.sort((a, b) => (a.share ?? 100) - (b.share ?? 100) || b.level - a.level);
	return [...picks, ...rest].slice(0, SHOWCASE_SIZE);
}

/** "3.5%" but "<1%" for the very rare and "100%" without decimals. */
export function shareLabel(share: number | null): string {
	if (share == null) return '–';
	if (share > 0 && share < 1) return '<1%';
	return `${share >= 10 ? Math.round(share) : Number(share.toFixed(1))}%`;
}
