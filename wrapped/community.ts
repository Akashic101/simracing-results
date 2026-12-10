import type { Sql } from 'postgres';
import { SINGLE_DRIVER, type WrappedConfig } from './config.ts';

/** One row per driver who raced in the period: the raw numbers every comparison is built from. */
export interface DriverMetrics {
	guid: string;
	name: string;
	sessions: number;
	races: number;
	podiums: number;
	tracks: number;
	cars: number;
	nightSessions: number;
	/** Average places gained in finished races (null with fewer than 5). */
	gained: number | null;
	laps: number;
	clean: number;
	historic: number;
	contacts: number;
}

export async function loadCommunity(sql: Sql, cfg: WrappedConfig): Promise<DriverMetrics[]> {
	const tz = cfg.timeZone;
	const from = sql`(${cfg.from}::date::timestamp at time zone ${tz})`;
	const until = sql`(${cfg.until}::date::timestamp at time zone ${tz})`;
	const rows = await sql<
		{
			g: string;
			name: string;
			sessions: number;
			races: number;
			podiums: number;
			tracks: number;
			cars: number;
			night: number;
			gained: number | null;
			finished: number;
			laps: number;
			clean: number;
			historic: number;
			contacts: number;
		}[]
	>`
		with s as (
			select id, type, date, track_name, track_config from sessions
			where duplicate_of is null and date >= ${from} and date < ${until}),
		r as (
			select r.driver_guid g,
				count(distinct r.session_id)::int sessions,
				count(distinct r.session_id) filter (where s.type = 'RACE')::int races,
				count(*) filter (where s.type = 'RACE' and r.position <= 3 and r.num_laps > 0 and not r.disqualified)::int podiums,
				count(distinct (s.track_name, s.track_config))::int tracks,
				count(distinct r.car_model)::int cars,
				count(distinct s.id) filter (where extract(hour from s.date at time zone ${tz}) >= 22
					or extract(hour from s.date at time zone ${tz}) < 4)::int night,
				avg(r.grid_position - r.position) filter (where s.type = 'RACE' and r.num_laps > 0
					and not r.disqualified and r.grid_position > 0)::float gained,
				count(*) filter (where s.type = 'RACE' and r.num_laps > 0 and not r.disqualified and r.grid_position > 0)::int finished
			from results r join s on s.id = r.session_id where r.driver_guid ~ ${SINGLE_DRIVER} group by 1),
		l as (
			select l.driver_guid g, count(*)::int laps, count(*) filter (where l.cuts = 0)::int clean,
				count(*) filter (where t.year < 1990)::int historic
			from laps l join s on s.id = l.session_id
			left join track_info t on t.track_name = s.track_name and t.track_config is not distinct from s.track_config
			group by 1),
		e as (
			select e.driver_guid g, count(*)::int contacts from events e join s on s.id = e.session_id
			where e.type = 'COLLISION_WITH_CAR' and not coalesce(e.after_session_end, false) group by 1)
		select r.*, d.name, coalesce(l.laps, 0) laps, coalesce(l.clean, 0) clean, coalesce(l.historic, 0) historic,
			coalesce(e.contacts, 0) contacts
		from r join drivers d on d.guid = r.g left join l using (g) left join e using (g)`;
	return rows
		.filter((r) => !cfg.ignoredNames.test(r.name.trim()))
		.map((r) => ({
			guid: r.g,
			name: r.name,
			sessions: r.sessions,
			races: r.races,
			podiums: r.podiums,
			tracks: r.tracks,
			cars: r.cars,
			nightSessions: r.night,
			gained: r.finished >= 5 ? r.gained : null,
			laps: r.laps,
			clean: r.clean,
			historic: r.historic,
			contacts: r.contacts
		}));
}

/** Where one driver stands on one measure. `top` is "top X%" (1 = best). */
export interface Standing {
	value: number;
	rank: number;
	of: number;
	top: number;
	/** 0–1, 1 = best in the community. */
	score: number;
	average: number;
}

type Measure = {
	value: (m: DriverMetrics) => number | null;
	/** Drivers with too little data are left out of the comparison. */
	eligible?: (m: DriverMetrics) => boolean;
	lowerIsBetter?: boolean;
};

export function standing(
	all: DriverMetrics[],
	me: DriverMetrics,
	measure: Measure
): Standing | null {
	const eligible = measure.eligible ?? (() => true);
	if (!eligible(me)) return null;
	const mine = measure.value(me);
	if (mine === null) return null;
	const values = all.filter(eligible).flatMap((m) => {
		const v = measure.value(m);
		return v === null ? [] : [v];
	});
	if (values.length < 5) return null;
	const better = values.filter((v) => (measure.lowerIsBetter ? v < mine : v > mine)).length;
	const rank = better + 1;
	return {
		value: mine,
		rank,
		of: values.length,
		top: Math.max(1, Math.ceil((rank / values.length) * 100)),
		score: values.length > 1 ? 1 - better / (values.length - 1) : 1,
		average: values.reduce((a, b) => a + b, 0) / values.length
	};
}

const atLeast = (laps: number) => (m: DriverMetrics) => m.laps >= laps;

export const MEASURES = {
	laps: { value: (m) => m.laps },
	races: { value: (m) => m.races },
	podiums: { value: (m) => m.podiums },
	tracks: { value: (m) => m.tracks },
	cleanShare: { value: (m) => m.clean / m.laps, eligible: atLeast(100) },
	contactRate: { value: (m) => (m.contacts / m.laps) * 100, eligible: atLeast(100) },
	podiumRate: { value: (m) => m.podiums / m.races, eligible: (m) => m.races >= 5 },
	nightShare: { value: (m) => m.nightSessions / m.sessions, eligible: (m) => m.sessions >= 10 },
	historicShare: { value: (m) => m.historic / m.laps, eligible: atLeast(100) },
	variety: { value: (m) => m.tracks + m.cars },
	gained: { value: (m) => m.gained, eligible: (m) => m.gained !== null }
} satisfies Record<string, Measure>;

export interface Comparison {
	label: string;
	display: string;
	average: string;
	standing: Standing;
}

export interface Personality {
	key: string;
	title: string;
	tagline: string;
	reason: string;
	/** Runner-up traits, shown as "also". */
	also: string[];
}

type Trait = {
	key: string;
	title: string;
	tagline: string;
	measure: Measure;
	/** Absolute floor so a trait only wins when it is really there. */
	floor: (m: DriverMetrics) => boolean;
	reason: (s: Standing) => string;
};

const pct = (v: number) => `${Math.round(v * 100)}%`;

const TRAITS: Trait[] = [
	{
		key: 'grinder',
		title: 'The Grinder',
		tagline: 'Practice, qualify, race, repeat. Nobody puts in laps like you.',
		measure: MEASURES.laps,
		floor: (m) => m.laps >= 500,
		reason: (s) => `Top ${s.top}% for laps driven`
	},
	{
		key: 'podium-hunter',
		title: 'Podium Hunter',
		tagline: 'When the flag drops, you are there at the sharp end.',
		measure: MEASURES.podiumRate,
		floor: (m) => m.races >= 5 && m.podiums / m.races >= 0.2,
		reason: (s) => `On the podium in ${pct(s.value)} of your races`
	},
	{
		key: 'charger',
		title: 'The Charger',
		tagline: 'Grid position is just a suggestion.',
		measure: MEASURES.gained,
		floor: (m) => (m.gained ?? 0) >= 1,
		reason: (s) => `+${s.value.toFixed(1)} places per race on average`
	},
	{
		key: 'time-traveller',
		title: 'Time Traveller',
		tagline: 'Why race in 2026 when 1967 is right there?',
		measure: MEASURES.historicShare,
		floor: (m) => m.laps >= 100 && m.historic / m.laps >= 0.35,
		reason: (s) => `${pct(s.value)} of your laps on historic tracks`
	},
	{
		key: 'night-owl',
		title: 'Night Owl',
		tagline: 'Your fastest laps happen after everyone else has logged off.',
		measure: MEASURES.nightShare,
		floor: (m) => m.sessions >= 10 && m.nightSessions / m.sessions >= 0.2,
		reason: (s) => `${pct(s.value)} of your sessions started after 22:00`
	},
	{
		key: 'collector',
		title: 'The Collector',
		tagline: 'Every car, every track, nothing left untried.',
		measure: MEASURES.variety,
		floor: (m) => m.tracks + m.cars >= 25,
		reason: (s) => `Top ${s.top}% for different cars and tracks`
	},
	{
		key: 'clean-machine',
		title: 'Clean Machine',
		tagline: 'Barely a scratch, barely a cut. The stewards love you.',
		measure: MEASURES.cleanShare,
		floor: (m) => m.laps >= 100 && m.clean / m.laps >= 0.9,
		reason: (s) => `${pct(s.value)} clean laps`
	},
	{
		key: 'bumper-car',
		title: 'Bumper Car',
		tagline: 'Rubbing is racing. You took that literally.',
		measure: MEASURES.contactRate,
		floor: (m) => m.laps >= 100 && (m.contacts / m.laps) * 100 >= 5,
		reason: (s) => `${s.value.toFixed(1)} car contacts every 100 laps`
	}
];

export function personality(all: DriverMetrics[], me: DriverMetrics): Personality {
	if (me.sessions < 5 || me.laps < 50) {
		return {
			key: 'new-blood',
			title: 'New Blood',
			tagline: 'Just getting started. Next year is yours.',
			reason: `${me.sessions} session${me.sessions === 1 ? '' : 's'} to warm up`,
			also: []
		};
	}
	const ranked = TRAITS.flatMap((t) => {
		if (!t.floor(me)) return [];
		const s = standing(all, me, t.measure);
		return s ? [{ t, s }] : [];
	}).sort((a, b) => b.s.score - a.s.score);
	const best = ranked[0];
	if (!best) {
		return {
			key: 'all-rounder',
			title: 'All-Rounder',
			tagline: 'A bit of everything, a lot of fun.',
			reason: `${me.sessions} sessions on ${me.tracks} tracks`,
			also: []
		};
	}
	return {
		key: best.t.key,
		title: best.t.title,
		tagline: best.t.tagline,
		reason: best.t.reason(best.s),
		also: ranked.slice(1, 3).map((r) => r.t.title)
	};
}

const fmt = (v: number, digits = 0) =>
	v.toLocaleString('en-GB', { maximumFractionDigits: digits, minimumFractionDigits: digits });

/** The rows of the "you vs the community" slide, in display order. Discord is added by the caller. */
export function comparisons(all: DriverMetrics[], me: DriverMetrics): Comparison[] {
	const rows: [string, Measure, (v: number) => string][] = [
		['Laps driven', MEASURES.laps, (v) => fmt(v)],
		['Races', MEASURES.races, (v) => fmt(v)],
		['Podiums', MEASURES.podiums, (v) => fmt(v)],
		['Clean laps', MEASURES.cleanShare, (v) => pct(v)],
		['Tracks driven', MEASURES.tracks, (v) => fmt(v)],
		[
			'Fewest car contacts',
			{ ...MEASURES.contactRate, lowerIsBetter: true },
			(v) => `${fmt(v, 1)} / 100 laps`
		]
	];
	return rows.flatMap(([label, measure, show]) => {
		const s = standing(all, me, measure);
		return s ? [{ label, display: show(s.value), average: show(s.average), standing: s }] : [];
	});
}
