import { decodeEntities } from './championship-score.ts';

/** One row of Server Manager's own standings table. */
export type OfficialStanding = {
	className: string | null;
	position: number;
	name: string;
	points: number;
};

/** The champion-page list (GET /championships): id, name and progress of each championship. */
export function parseChampionshipList(html: string) {
	const rows = html.matchAll(
		/<tr>\s*<td>\s*<a href="\/championship\/([0-9a-f-]{36})">([^<]*)<\/a>[\s\S]*?<td>\s*([\d.]+)%[\s\S]*?<td>\s*(\d+)\s*<\/td>\s*<td>\s*(\d+)\s*<\/td>\s*<td>\s*(\d+)\s*<\/td>/g
	);
	return [...rows].map((m) => ({
		id: m[1]!,
		name: decodeEntities(m[2]!.trim()),
		progress: Number(m[3]),
		events: Number(m[4]),
		classes: Number(m[5]),
		entrants: Number(m[6])
	}));
}

function cells(row: string): { text: string; rowspan: boolean }[] {
	return [...row.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)].map((m) => ({
		rowspan: /rowspan/.test(m[1]!),
		text: decodeEntities(
			m[2]!
				.replace(/<[^>]+>/g, ' ')
				.replace(/\s+/g, ' ')
				.trim()
		)
	}));
}

function table(html: string, paneId: string, nameCol: number): OfficialStanding[] {
	const start = html.indexOf(`id="${paneId}" role="tabpanel"`);
	if (start < 0) return [];
	const end = html.indexOf('</table>', start);
	const body = html.slice(html.indexOf('<tbody>', start), end);
	const out: OfficialStanding[] = [];
	let className: string | null = null;
	for (const m of body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
		let c = cells(m[1]!);
		if (c[0]?.rowspan) {
			className = c[0].text;
			c = c.slice(1);
		}
		if (c.length < 3) continue;
		out.push({
			className,
			position: Number(c[0]!.text),
			name: c[nameCol]!.text,
			points: Number(c[c.length - 1]!.text)
		});
	}
	return out;
}

/** Driver and team standings as Server Manager shows them on /championship/<id>. */
export function parseOfficialStandings(html: string) {
	return { drivers: table(html, 'drivers', 1), teams: table(html, 'teams', 1) };
}
