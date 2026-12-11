import { describe, expect, it, vi } from 'vitest';
import {
	confirmWithSteam,
	readSteamResponse,
	safeNext,
	STEAM_OPENID,
	steamLoginUrl
} from './steam.ts';

const RETURN = 'https://example.com/auth/steam/callback?state=abc';
const NOW = Date.parse('2026-12-10T21:00:30Z');
const GUID = '76561198000000001';

function answer(overrides: Record<string, string | null> = {}) {
	const p = new URLSearchParams({
		'openid.ns': 'http://specs.openid.net/auth/2.0',
		'openid.mode': 'id_res',
		'openid.op_endpoint': STEAM_OPENID,
		'openid.claimed_id': `https://steamcommunity.com/openid/id/${GUID}`,
		'openid.identity': `https://steamcommunity.com/openid/id/${GUID}`,
		'openid.return_to': RETURN,
		'openid.response_nonce': '2026-12-10T21:00:00Zx1y2z3',
		'openid.assoc_handle': '1234567890',
		'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
		'openid.sig': 'c2ln'
	});
	for (const [k, v] of Object.entries(overrides)) {
		if (v === null) p.delete(k);
		else p.set(k, v);
	}
	return p;
}

describe('steamLoginUrl', () => {
	it('asks Steam to pick the identity and come back', () => {
		const url = new URL(steamLoginUrl(RETURN, 'https://example.com'));
		expect(url.origin + url.pathname).toBe(STEAM_OPENID);
		expect(url.searchParams.get('openid.mode')).toBe('checkid_setup');
		expect(url.searchParams.get('openid.return_to')).toBe(RETURN);
		expect(url.searchParams.get('openid.realm')).toBe('https://example.com');
		expect(url.searchParams.get('openid.claimed_id')).toBe(
			'http://specs.openid.net/auth/2.0/identifier_select'
		);
	});
});

describe('readSteamResponse', () => {
	it('reads the SteamID64 from a valid answer', () => {
		expect(readSteamResponse(answer(), RETURN, NOW)).toEqual({ ok: true, steamGuid: GUID });
	});

	it.each([
		['cancelled', { 'openid.mode': 'cancel' }],
		['another provider', { 'openid.op_endpoint': 'https://evil.example/openid' }],
		[
			'another return URL',
			{ 'openid.return_to': 'https://example.com/auth/steam/callback?state=other' }
		],
		[
			'a claimed id that is not Steam',
			{ 'openid.claimed_id': 'https://evil.example/openid/id/76561198000000001' }
		],
		[
			'identity and claimed id differ',
			{ 'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000002' }
		],
		[
			'an unsigned return URL',
			{ 'openid.signed': 'op_endpoint,claimed_id,identity,response_nonce' }
		],
		['an old answer', { 'openid.response_nonce': '2026-12-10T20:50:00Zabc' }],
		['no nonce', { 'openid.response_nonce': null }],
		[
			'a short id',
			{
				'openid.claimed_id': 'https://steamcommunity.com/openid/id/123',
				'openid.identity': 'https://steamcommunity.com/openid/id/123'
			}
		]
	])('rejects %s', (_label, overrides) => {
		expect(readSteamResponse(answer(overrides), RETURN, NOW).ok).toBe(false);
	});
});

describe('confirmWithSteam', () => {
	/** A fetch stand-in that always answers with this text. */
	const steamSays = (text: string, status = 200) =>
		vi.fn<typeof fetch>(() => Promise.resolve(new Response(text, { status })));

	it('posts the answer back with check_authentication', async () => {
		const fetchFn = steamSays('ns:http://specs.openid.net/auth/2.0\nis_valid:true\n');
		expect(await confirmWithSteam(answer(), fetchFn)).toBe(true);
		const [url, init] = fetchFn.mock.calls[0] ?? [];
		expect(url).toBe(STEAM_OPENID);
		const sent = init?.body as URLSearchParams;
		expect(sent.get('openid.mode')).toBe('check_authentication');
		expect(sent.get('openid.sig')).toBe('c2ln');
	});

	it('treats anything but is_valid:true as no', async () => {
		const no = steamSays('ns:http://specs.openid.net/auth/2.0\nis_valid:false\n');
		expect(await confirmWithSteam(answer(), no)).toBe(false);
		const down = steamSays('oops', 503);
		expect(await confirmWithSteam(answer(), down)).toBe(false);
	});
});

describe('safeNext', () => {
	it('keeps same-site paths only', () => {
		expect(safeNext('/drivers?q=a')).toBe('/drivers?q=a');
		expect(safeNext('//evil.example')).toBe('/');
		expect(safeNext('https://evil.example')).toBe('/');
		expect(safeNext('/\\evil.example')).toBe('/');
		expect(safeNext(null, '/account')).toBe('/account');
	});
});
