import { supabase } from '#lib/server/supabase.ts';
import { parseRaceControl, type LiveServer, type RaceControl } from '#lib/live.ts';

// What's happening on the servers right now, read from Server Manager's race control websocket.
// Its first message (event 200) is the full state: session, track and connected drivers.

const TIMEOUT_MS = 4000;
const TTL_MS = 30_000;
let cached: { at: number; value: Promise<LiveServer[]> } | null = null;

function firstMessage(url: string): Promise<RaceControl | null> {
	return new Promise((done) => {
		let ws: WebSocket;
		try {
			ws = new WebSocket(url);
		} catch {
			done(null);
			return;
		}
		const finish = (v: RaceControl | null) => {
			clearTimeout(timer);
			try {
				ws.close();
			} catch {
				// already closed
			}
			done(v);
		};
		const timer = setTimeout(() => finish(null), TIMEOUT_MS);
		ws.onmessage = (e) => {
			try {
				const msg = JSON.parse(String(e.data)) as { EventType?: number; Message?: RaceControl };
				if (msg.EventType === 200) finish(msg.Message ?? null);
			} catch {
				finish(null);
			}
		};
		ws.onerror = () => finish(null);
		ws.onclose = () => finish(null);
	});
}

async function read(): Promise<LiveServer[]> {
	const { data: list } = await supabase
		.from('servers')
		.select('slug, name, base_url')
		.eq('enabled', true)
		.eq('listed', true)
		.order('sort_order');
	if (!list) return [];
	const states = await Promise.all(
		list.map(async (s) => {
			const url = `${s.base_url.replace(/^http/, 'ws')}/api/race-control`;
			const rc = await firstMessage(url);
			return rc ? parseRaceControl(s, rc) : null;
		})
	);
	// A server with no track loaded isn't running a session.
	return states.filter((s): s is LiveServer => s !== null && s.track !== '');
}

/** Every reachable server's session, remembered for 30 seconds. */
export function liveServers(): Promise<LiveServer[]> {
	if (!cached || Date.now() - cached.at > TTL_MS) {
		cached = { at: Date.now(), value: read().catch(() => []) };
	}
	return cached.value;
}
