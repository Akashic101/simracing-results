/** First letter for the A–Z bar: accents removed, digits and symbols grouped under "#". */
export function initial(name: string | null | undefined): string {
	const c = (name ?? '').trim().normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase();
	return c >= 'A' && c <= 'Z' ? c : '#';
}

/** Lower case without accents, for searching "jose" to find "José". */
export function fold(s: string | null | undefined): string {
	return (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Sorts names A–Z the way people expect (case and accents ignored). */
export const byName = new Intl.Collator('en', { sensitivity: 'base', numeric: true }).compare;
