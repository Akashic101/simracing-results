const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** ISO weekday (1 = Monday … 7 = Sunday) to its English name. */
export function weekdayName(isoDay: number): string {
	return WEEKDAYS[isoDay - 1] ?? '';
}

/** "21:00:00" -> "21:00" */
export function shortTime(time: string | null | undefined): string {
	return time ? time.slice(0, 5) : '';
}

/** "Europe/Berlin" -> "Berlin" */
export function zoneLabel(zone: string | null | undefined): string {
	return zone ? (zone.split('/').pop() ?? zone).replace(/_/g, ' ') : '';
}
