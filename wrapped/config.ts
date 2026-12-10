/** Settings for one Wrapped edition. Dates are local (Europe/Berlin) and the end is exclusive. */
export interface WrappedConfig {
	year: number;
	/** Racing data window. */
	from: string;
	until: string;
	/** Discord data window (the Discord stats only start mid-December 2025). */
	discordFrom: string;
	discordUntil: string;
	timeZone: string;
	/** Channels never shown as "favourite channel" (matched against the channel name). */
	hiddenChannels: RegExp;
	/** Driver names that are not people (placeholders, team or event entries). */
	ignoredNames: RegExp;
}

/**
 * A real driver is one Steam ID (17 digits). Team cars are logged with several IDs joined by ";"
 * and are not people, so they never get a Wrapped and are left out of every comparison.
 */
export const SINGLE_DRIVER = '^[0-9]{17}$';

export function configFor(year: number, untilInclusive = `${year}-12-14`): WrappedConfig {
	const until = new Date(`${untilInclusive}T00:00:00Z`);
	until.setUTCDate(until.getUTCDate() + 1);
	const end = until.toISOString().slice(0, 10);
	const discordStart = new Date(`${end}T00:00:00Z`);
	discordStart.setUTCFullYear(discordStart.getUTCFullYear() - 1);
	return {
		year,
		from: `${year}-01-01`,
		until: end,
		discordFrom: discordStart.toISOString().slice(0, 10),
		discordUntil: end,
		timeZone: 'Europe/Berlin',
		hiddenChannels: /mod|admin|staff|log|bot|team-only|private/i,
		ignoredNames: /^(player|syndicate champions|montres rolex.*)$/i
	};
}
