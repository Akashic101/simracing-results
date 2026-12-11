import { ADMIN_ROLE_IDS, DISCORD_BOT_TOKEN, DISCORD_GUILD_ID } from '$app/env/private';
import { hasRole, modDiscordId } from '#lib/mods.ts';

/** How long a member's roles are remembered, so not every click asks Discord. */
const TTL_MS = 5 * 60_000;
const cache = new Map<string, { roles: string[]; until: number }>();

export class DiscordUnavailable extends Error {}

/**
 * The member's role ids in our Discord server; [] when they aren't a member.
 * Throws DiscordUnavailable when Discord can't be asked (no token, outage, rate limit).
 */
async function memberRoles(discordId: string): Promise<string[]> {
	const hit = cache.get(discordId);
	if (hit && hit.until > Date.now()) return hit.roles;
	if (!DISCORD_BOT_TOKEN) throw new DiscordUnavailable('DISCORD_BOT_TOKEN is not set');

	const res = await fetch(
		`https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${encodeURIComponent(discordId)}`,
		{
			headers: {
				authorization: `Bot ${DISCORD_BOT_TOKEN}`,
				'user-agent': 'DiscordBot (https://syndicate-motorsport.com, 1.0)'
			},
			signal: AbortSignal.timeout(5000)
		}
	).catch((e: unknown) => {
		throw new DiscordUnavailable(`Discord didn't answer: ${String(e)}`);
	});

	let roles: string[];
	if (res.status === 404)
		roles = []; // not (or no longer) a member
	else if (res.ok) roles = ((await res.json()) as { roles?: string[] }).roles ?? [];
	else throw new DiscordUnavailable(`Discord answered ${res.status}`);

	if (cache.size > 1000) cache.clear();
	cache.set(discordId, { roles, until: Date.now() + TTL_MS });
	return roles;
}

/** Whether the signed-in user has one of the admin roles (the "Mod" role) on Discord. */
export async function isMod(session: App.Session | null): Promise<boolean> {
	const id = session && modDiscordId(session.user, session.account);
	if (!id) return false;
	return hasRole(await memberRoles(id), ADMIN_ROLE_IDS);
}

/** Like isMod, but false when Discord can't be asked (for the header's Admin link). */
export async function isModOrFalse(session: App.Session | null): Promise<boolean> {
	try {
		return await isMod(session);
	} catch {
		return false;
	}
}
