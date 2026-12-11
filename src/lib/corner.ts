/** "Your corner" on the home page: a signed-in driver's latest race, standings and unlocks. */
export type Corner =
	| { signedIn: false }
	| { signedIn: true; name: string; steamGuid: null }
	| {
			signedIn: true;
			name: string;
			steamGuid: string;
			stats: { races: number; wins: number; podiums: number } | null;
			rating: { elo: number; license: string; safety: string | null } | null;
			lastRace: {
				server: string;
				file: string;
				date: string;
				track: string;
				trackConfig: string;
				position: number;
				field: number;
				/** Raced in the last two weeks and not rated yet: ask for a rating. */
				askToRate: boolean;
			} | null;
			championships: {
				slug: string;
				name: string;
				standing: number;
				points: number;
				drivers: number;
			}[];
			/** The next round of one of their championships, else the next race on the calendar. */
			next: {
				title: string;
				startsAt: string;
				url: string | null;
				championship: string | null;
			} | null;
			achievement: { name: string; icon: string | null; unlockedAt: string } | null;
	  };

/** "1st", "2nd", "3rd", "11th", "22nd" */
export function ordinal(n: number): string {
	const tens = n % 100;
	if (tens >= 11 && tens <= 13) return `${n}th`;
	return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}
