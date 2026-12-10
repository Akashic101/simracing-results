/**
 * ELO licences and safety ratings, as shown on profiles. Both are calculated elsewhere and
 * copied in hourly (driver_ratings); these scales only describe them.
 */

export interface Licence {
	name: 'Rookie' | 'Bronze' | 'Silver' | 'Gold';
	/** Lowest ELO for this licence. */
	min: number;
	colour: string;
}

/** Lowest licence first. */
export const LICENCES: Licence[] = [
	{ name: 'Rookie', min: 0, colour: '#9aa7b4' },
	{ name: 'Bronze', min: 1500, colour: '#c47f4a' },
	{ name: 'Silver', min: 1575, colour: '#c3ccd5' },
	{ name: 'Gold', min: 1675, colour: '#e3b341' }
];

/** Best first. */
export const SAFETY_RATINGS = [
	{ name: 'S', colour: '#10b981' },
	{ name: 'A', colour: '#60a5fa' },
	{ name: 'B', colour: '#f59e0b' },
	{ name: 'C', colour: '#f97316' },
	{ name: 'D', colour: '#ef4444' },
	{ name: 'E', colour: '#9aa7b4' }
] as const;

export function licence(name: string | null | undefined): Licence | null {
	return LICENCES.find((l) => l.name === name) ?? null;
}

export function safetyColour(rating: string | null | undefined): string | null {
	return SAFETY_RATINGS.find((s) => s.name === rating)?.colour ?? null;
}

/** "Silver from 1575 ELO · Gold at 1675, 31 to go" */
export function licenceNote(name: string, elo: number): string {
	const i = LICENCES.findIndex((l) => l.name === name);
	const current = LICENCES[i];
	if (!current) return '';
	const next = LICENCES[i + 1];
	const from =
		current.min > 0 || !next
			? `${current.name} from ${current.min} ELO`
			: `${current.name} below ${next.min} ELO`;
	if (!next) return `${from} · highest licence`;
	return `${from} · ${next.name} at ${next.min}, ${Math.max(1, next.min - elo)} to go`;
}

/** Where a rank sits: #24 of 90, top 23%. Ranks can run past the rated count after ties. */
export function rankLabel(
	rank: number | null,
	ratedDrivers: number | null,
	percentile: number | null
) {
	if (rank == null) return null;
	const of = Math.max(ratedDrivers ?? 0, rank);
	const top = percentile == null ? null : Math.max(1, 100 - percentile);
	return { rank: `#${rank}`, of: `of ${of} rated`, top: top == null ? null : `top ${top}%` };
}
