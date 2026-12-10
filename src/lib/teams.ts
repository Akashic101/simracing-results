/** Placeholder team names that mean "no team" (same list as public.team_key()).
 * Teams are only shown as part of an entry: a driver picks a team per championship. */
const NO_TEAM = new Set([
	'privateer',
	'private',
	'independent',
	'none',
	'no team',
	'no',
	'n/a',
	'na',
	'tba',
	'tbd',
	'-',
	'--',
	'.',
	'?'
]);

/** Same normalisation as the database function public.team_key(): case and spacing don't matter. */
export function teamKey(team: string | null | undefined): string | null {
	if (!team) return null;
	const key = team.trim().replace(/\s+/g, ' ').toLowerCase();
	return key === '' || NO_TEAM.has(key) ? null : key;
}
