/** Championship helpers shared by the championship page and its tests. */

export type ClassRules = {
	points: number[];
	fastestLap: number;
	pole: number;
	secondRace: number;
	minRaceTime: number;
};

/** "25 · 18 · 15 · …" for the points table, collapsing a long tail of equal values. */
export function pointsTable(points: number[]): string {
	const last = points.length - 1;
	let tail = last;
	while (tail > 0 && points[tail - 1] === points[last]) tail--;
	const shown = tail < last - 1 ? [...points.slice(0, tail + 1)] : points;
	const text = shown.map(fmt).join(' · ');
	return tail < last - 1 ? `${text} … down to P${points.length}` : text;
}

/** Plain-language rules of one class, plus the championship-wide ones. */
export function scoringRules(
	c: ClassRules,
	opts: { dropWorst: number; multipliers: number[] }
): string[] {
	const rules: string[] = [];
	if (c.points.length) rules.push(`Points for P1 to P${c.points.length}: ${pointsTable(c.points)}`);
	if (c.secondRace !== 1)
		rules.push(
			c.secondRace === 0
				? 'The second race of a round scores no points'
				: `The second race of a round scores ×${fmt(c.secondRace)}`
		);
	if (c.fastestLap) rules.push(`${plus(c.fastestLap)} for the fastest lap of a race`);
	if (c.pole) rules.push(`${plus(c.pole)} for pole position`);
	if (c.minRaceTime)
		rules.push(`Score only with at least ${fmt(c.minRaceTime)}% of the winner's race time`);
	const doubled = opts.multipliers.filter((m) => m > 1).length;
	const skipped = opts.multipliers.filter((m) => m === 0).length;
	if (doubled)
		rules.push(
			`${doubled === 1 ? 'One round scores' : `${doubled} rounds score`} more (marked ×${fmt(Math.max(...opts.multipliers))})`
		);
	if (skipped)
		rules.push(
			`${skipped === 1 ? 'One round doesn’t' : `${skipped} rounds don’t`} count for points`
		);
	if (opts.dropWorst)
		rules.push(
			`Each driver’s ${opts.dropWorst === 1 ? 'worst round is' : `${opts.dropWorst} worst rounds are`} dropped`
		);
	return rules;
}

function plus(n: number): string {
	return `+${fmt(n)} point${n === 1 ? '' : 's'}`;
}

/** Points with up to two decimals, no trailing zeros. */
export function fmt(n: number): string {
	return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

/** Whether an id names one Steam account (not a car shared in a driver swap). */
export function isSteamId(id: string): boolean {
	return /^\d{17}$/.test(id);
}
