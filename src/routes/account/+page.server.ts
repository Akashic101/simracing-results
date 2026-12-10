import { adminClient, displayName } from '#lib/server/auth.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
	// About one visitor: never cached.
	setHeaders({ 'cache-control': 'private, no-store' });

	const session = await locals.session();
	if (!session) return { signedIn: false as const };

	const { user, account } = session;
	let driverName: string | null = null;
	if (account?.steam_guid) {
		const { data } = await locals.supabase
			.from('drivers')
			.select('name')
			.eq('guid', account.steam_guid)
			.maybeSingle();
		driverName = data?.name ?? null;
	}

	return {
		signedIn: true as const,
		name: displayName(user, account),
		avatarUrl: account?.discord_avatar_url ?? null,
		hasAccount: !!account,
		steam: account?.steam_guid
			? {
					guid: account.steam_guid,
					driverName,
					source: account.steam_link_source,
					linkedAt: account.steam_linked_at
				}
			: null,
		canLinkSteam: !!adminClient()
	};
};
