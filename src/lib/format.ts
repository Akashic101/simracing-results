/** 116155 -> "1:56.155" */
export function lapTime(ms: number | null | undefined): string {
	if (ms === null || ms === undefined || ms <= 0) return '–';
	const minutes = Math.floor(ms / 60_000);
	const seconds = Math.floor((ms % 60_000) / 1000);
	const millis = ms % 1000;
	const s = `${seconds.toString().padStart(minutes > 0 ? 2 : 1, '0')}.${millis.toString().padStart(3, '0')}`;
	return minutes > 0 ? `${minutes}:${s}` : s;
}

/** Race time: 1533215 -> "25:33.215", over an hour -> "1:02:03.456" */
export function raceTime(ms: number | null | undefined): string {
	if (ms === null || ms === undefined || ms <= 0) return '–';
	const hours = Math.floor(ms / 3_600_000);
	const rest = lapTime(ms % 3_600_000);
	if (hours === 0) return rest;
	const [m = '0', s = '0'] = rest.includes(':') ? rest.split(':') : ['0', rest];
	return `${hours}:${m.padStart(2, '0')}:${s.padStart(6, '0')}`;
}

/** Sector or gap: 1234 -> "+1.234" */
export function gap(ms: number | null | undefined): string {
	if (ms === null || ms === undefined) return '–';
	return `+${lapTime(Math.abs(ms))}`;
}

export function sector(ms: number | null | undefined): string {
	if (ms === null || ms === undefined || ms <= 0) return '–';
	return (ms / 1000).toFixed(3);
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
	day: '2-digit',
	month: 'short',
	year: 'numeric'
});
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
	day: '2-digit',
	month: 'short',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Berlin'
});

export function day(iso: string | null | undefined): string {
	return iso ? dateFormat.format(new Date(iso)) : '–';
}

export function dateTime(iso: string | null | undefined): string {
	return iso ? dateTimeFormat.format(new Date(iso)) : '–';
}

const ACRONYMS = new Set([
	'tcr',
	'gt',
	'gtd',
	'gte',
	'dtm',
	'bmw',
	'amg',
	'gp',
	'f1',
	'ks',
	'usa',
	'uk',
	'v8',
	'ii',
	'iii',
	'iv',
	'evo',
	'rsr',
	'lmp',
	'lmp1',
	'lmp2',
	'gtr',
	'srt',
	'nsx',
	'ac',
	'cr'
]);

const PREFIXES = /^(ks_|rss_|vrc_|fw_|tatuusfa1_|acu_|rt_|lilski_|urd_|gp_|ddm_|pm3dm_)/i;

/** ks_vallelunga -> "Vallelunga", fw_audi_rs3_tcr_2024 -> "Audi RS3 TCR 2024" */
export function prettyName(id: string | null | undefined): string {
	if (!id) return '–';
	const words = id
		.replace(PREFIXES, '')
		.split(/[_\s]+/)
		.filter(Boolean)
		.map((w) => {
			const lower = w.toLowerCase();
			if (ACRONYMS.has(lower) || (/\d/.test(w) && /[a-z]/i.test(w) && w.length <= 4))
				return w.toUpperCase();
			return lower.charAt(0).toUpperCase() + lower.slice(1);
		});
	return words.join(' ') || id;
}

export function sessionLabel(type: string, variant?: string | null): string {
	const base = { PRACTICE: 'Practice', QUALIFY: 'Qualifying', RACE: 'Race' }[type] ?? type;
	if (variant === 'time-attack') return 'Time attack';
	if (variant === 'combined') return `${base} (combined)`;
	return base;
}

export function number(n: number | null | undefined): string {
	return n === null || n === undefined ? '–' : n.toLocaleString('en-GB');
}
