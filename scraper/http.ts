const USER_AGENT = 'simracing-results-scraper/1.0';
const TIMEOUT_MS = 60_000;

export class HttpError extends Error {
	constructor(
		message: string,
		readonly status: number
	) {
		super(message);
	}
}

async function sleep(ms: number) {
	await new Promise((resolve) => setTimeout(resolve, ms));
}

/** GET with a timeout and up to three attempts on network errors and 5xx responses. */
export async function fetchText(url: string, attempts = 3): Promise<string> {
	let lastError: unknown;
	for (let attempt = 1; attempt <= attempts; attempt++) {
		try {
			const res = await fetch(url, {
				headers: { 'user-agent': USER_AGENT },
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.ok) return await res.text();
			const err = new HttpError(`GET ${url} -> ${res.status}`, res.status);
			if (res.status < 500) throw err;
			lastError = err;
		} catch (err) {
			if (err instanceof HttpError && err.status < 500) throw err;
			lastError = err;
		}
		if (attempt < attempts) await sleep(1000 * 2 ** attempt);
	}
	throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

const DOWNLOAD_RE = /href="\/results\/download\/([^"/?#]+)\.json"/g;
const TITLE_RE = /<title>\s*Results\s*\/\s*([^<|]+?)\s*(?:\||<)/;

export interface ResultsPage {
	files: string[];
	title: string | null;
}

/** Reads one page of a server's results list. A page past the end lists no files. */
export async function fetchResultsPage(baseUrl: string, page: number): Promise<ResultsPage> {
	const html = await fetchText(`${baseUrl}/results?page=${page}`);
	const files = [...new Set([...html.matchAll(DOWNLOAD_RE)].map((m) => decodeURIComponent(m[1]!)))];
	const title = TITLE_RE.exec(html)?.[1]?.trim() ?? null;
	return { files, title };
}

export function resultFileUrl(baseUrl: string, fileName: string): string {
	return `${baseUrl}/results/download/${encodeURIComponent(fileName)}.json`;
}
