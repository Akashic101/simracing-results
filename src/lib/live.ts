/** A Server Manager server's current session, for "Live on the servers" on the home page. */
export interface LiveServer {
	slug: string;
	name: string;
	track: string;
	trackConfig: string;
	/** The track's own name from its content, when the server knows it. */
	trackName: string | null;
	/** Practice, Qualifying, Race, or the server's own name for it (e.g. Booking). */
	session: string;
	/** Laps for a race over laps; null for timed sessions. */
	laps: number | null;
	/** When a timed session ends (ISO), if known and still ahead. */
	endsAt: string | null;
	/** Connected drivers, in running order. */
	drivers: { name: string; car: string | null }[];
}

/** Servers with drivers on track first (most drivers first), then the quiet ones. */
export function liveOrder(servers: LiveServer[]): LiveServer[] {
	return [...servers].sort(
		(a, b) => b.drivers.length - a.drivers.length || a.name.localeCompare(b.name)
	);
}

/** "12 min left", "1 h 5 min left", or null (unknown, over, or an open practice of days). */
export function timeLeft(endsAt: string | null, now = Date.now()): string | null {
	if (!endsAt) return null;
	const min = Math.round((Date.parse(endsAt) - now) / 60_000);
	if (!Number.isFinite(min) || min < 1 || min > 4 * 60) return null;
	return min < 60 ? `${min} min left` : `${Math.floor(min / 60)} h ${min % 60} min left`;
}

/** The parts of Server Manager's race control state (event 200) we use. */
export interface RaceControl {
	SessionInfo?: {
		Track?: string;
		TrackConfig?: string;
		Name?: string;
		Type?: number;
		Time?: number; // minutes, for timed sessions
		Laps?: number;
	};
	TrackInfo?: { name?: string };
	SessionStartTime?: string;
	ConnectedDrivers?: {
		Drivers?: Record<string, { CarInfo?: { DriverName?: string; CarName?: string } }>;
		GUIDsInPositionalOrder?: string[];
	};
}

const SESSION: Record<number, LiveServer['session']> = {
	1: 'Practice',
	2: 'Qualifying',
	3: 'Race'
};

export function parseRaceControl(
	server: { slug: string; name: string },
	rc: RaceControl,
	now = Date.now()
): LiveServer {
	const info = rc.SessionInfo ?? {};
	const connected = rc.ConnectedDrivers?.Drivers ?? {};
	const order = rc.ConnectedDrivers?.GUIDsInPositionalOrder ?? [];
	const guids = [...order, ...Object.keys(connected).filter((g) => !order.includes(g))];
	const drivers = guids
		.map((g) => connected[g]?.CarInfo)
		.filter((c) => !!c)
		.map((c) => ({ name: c.DriverName?.trim() || 'Driver', car: c.CarName?.trim() || null }));

	const start = rc.SessionStartTime ? Date.parse(rc.SessionStartTime) : NaN;
	const minutes = info.Laps ? 0 : (info.Time ?? 0);
	const endsAt =
		minutes > 0 && Number.isFinite(start) && start + minutes * 60_000 > now
			? new Date(start + minutes * 60_000).toISOString()
			: null;

	return {
		slug: server.slug,
		name: server.name,
		track: info.Track ?? '',
		trackConfig: info.TrackConfig ?? '',
		trackName: rc.TrackInfo?.name?.trim() || null,
		session: SESSION[info.Type ?? 0] ?? (info.Name || 'Session'),
		laps: info.Laps || null,
		endsAt,
		drivers
	};
}
