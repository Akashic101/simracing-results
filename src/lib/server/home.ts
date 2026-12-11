import { site } from '#lib/site.ts';
import { supabase } from '#lib/server/supabase.ts';

// Home page highlights. Each returns an empty result on failure, so the home page never breaks.

const DAY = 24 * 3600 * 1000;
const since = (days: number) => new Date(Date.now() - days * DAY).toISOString();

/** Track records (fastest of all drivers, at least 3 drivers) set in the last three weeks. */
export async function freshRecords(limit = 5) {
	const { data } = await supabase
		.from('lap_record_holders')
		.select(
			'track_name, track_config, car_model, driver_guid, driver_name, lap_time_ms, date, drivers, runner_up_ms, runner_up_name, server_slug, file_name'
		)
		.gte('date', since(21))
		.gte('drivers', 3)
		.order('date', { ascending: false })
		.order('lap_time_ms')
		.limit(limit);
	return data ?? [];
}

export interface UnlockGroup {
	key: string;
	name: string;
	icon: string | null;
	level: number;
	/** Newest first. */
	drivers: { guid: string; name: string }[];
	at: string;
}

/** Latest achievement unlocks, grouped per achievement (a new one can unlock for many at once). */
export async function recentUnlocks(groups = 5): Promise<UnlockGroup[]> {
	const { data } = await supabase
		.from('driver_achievements')
		.select('driver_guid, unlocked_at, achievement:achievements!inner(key, name, icon_url, level)')
		.neq('source', 'legacy')
		.gte('unlocked_at', since(30))
		.order('unlocked_at', { ascending: false })
		.limit(60);
	if (!data?.length) return [];

	const { data: names } = await supabase
		.from('driver_stats')
		.select('guid, name')
		.in('guid', [...new Set(data.map((u) => u.driver_guid))]);
	const nameOf = new Map((names ?? []).map((d) => [d.guid, d.name]));

	const byKey = new Map<string, UnlockGroup>();
	for (const u of data) {
		const a = u.achievement;
		let g = byKey.get(a.key);
		if (!g) {
			if (byKey.size >= groups) continue;
			g = {
				key: a.key,
				name: a.name,
				icon: a.icon_url,
				level: a.level,
				drivers: [],
				at: u.unlocked_at
			};
			byKey.set(a.key, g);
		}
		g.drivers.push({ guid: u.driver_guid, name: nameOf.get(u.driver_guid) ?? 'Driver' });
	}
	return [...byKey.values()];
}

/** Drivers first seen on our servers in the last 30 days. */
export async function newcomers(limit = 12) {
	const { data, count } = await supabase
		.from('drivers')
		.select('guid, name, nation, first_seen', { count: 'exact' })
		.gte('first_seen', since(30))
		.order('first_seen', { ascending: false })
		.limit(limit);
	return { drivers: data ?? [], total: count ?? 0 };
}

const INVITE = new URL(site.discordInvite).pathname.split('/').pop() ?? '';
let discordCache: { at: number; value: { members: number; online: number } | null } | null = null;

/** Members and members online, from the public invite (no bot needed). Kept for 10 minutes. */
export async function discordCounts(): Promise<{ members: number; online: number } | null> {
	if (discordCache && Date.now() - discordCache.at < 10 * 60_000) return discordCache.value;
	let value: { members: number; online: number } | null = null;
	try {
		const res = await fetch(
			`https://discord.com/api/v10/invites/${encodeURIComponent(INVITE)}?with_counts=true`,
			{ signal: AbortSignal.timeout(3000) }
		);
		if (res.ok) {
			const j = (await res.json()) as {
				approximate_member_count?: number;
				approximate_presence_count?: number;
			};
			if (j.approximate_member_count)
				value = { members: j.approximate_member_count, online: j.approximate_presence_count ?? 0 };
		}
	} catch {
		// Discord didn't answer: the card shows without numbers.
	}
	discordCache = { at: Date.now(), value };
	return value;
}
