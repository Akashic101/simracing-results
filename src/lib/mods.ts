/** Who may open the admin pages: members with the "Mod" role on our Discord server. */

interface DiscordUser {
	user_metadata: Record<string, unknown>;
	identities?: { provider: string; id: string }[] | null;
}

const SNOWFLAKE = /^\d{5,25}$/;

/** The user's Discord id: from their account, else from the Discord sign-in. */
export function modDiscordId(
	user: DiscordUser,
	account: { discord_id: string } | null
): string | null {
	const candidates = [
		account?.discord_id,
		user.identities?.find((i) => i.provider === 'discord')?.id,
		user.user_metadata.provider_id,
		user.user_metadata.sub
	];
	for (const id of candidates) if (typeof id === 'string' && SNOWFLAKE.test(id)) return id;
	return null;
}

export function hasRole(roles: readonly string[], allowed: readonly string[]): boolean {
	return roles.some((r) => allowed.includes(r));
}

/** Paths under /admin (and /admin itself), which only mods may open. */
export function isAdminPath(pathname: string): boolean {
	return pathname === '/admin' || pathname.startsWith('/admin/');
}
