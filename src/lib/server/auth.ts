import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { Cookies } from '@sveltejs/kit';
import { SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL } from '$app/env/private';
import type { Database } from '#lib/database.types.ts';

export type Account = Database['public']['Tables']['accounts']['Row'];

/**
 * A Supabase client acting as the visitor: it reads and refreshes the session cookies.
 * The cookies are httpOnly because only the server ever talks to Supabase Auth.
 */
export function userClient(cookies: Cookies) {
	return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
		cookies: {
			getAll: () => cookies.getAll(),
			// hooks.server.ts makes every response that sets these cookies uncacheable.
			setAll(toSet) {
				for (const { name, value, options } of toSet)
					cookies.set(name, value, { ...options, path: '/', httpOnly: true, sameSite: 'lax' });
			}
		}
	});
}

/** True when the request carries Supabase session cookies (saves a round trip when not). */
export function hasSessionCookie(cookies: Cookies): boolean {
	return cookies.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'));
}

/** The signed-in user, checked with Supabase Auth (not just read from the cookie). */
export async function currentUser(
	supabase: SupabaseClient<Database>,
	cookies: Cookies
): Promise<User | null> {
	if (!hasSessionCookie(cookies)) return null;
	const { data, error } = await supabase.auth.getUser();
	return error ? null : data.user;
}

/** The Discord name to show: from the account, else from Discord's profile. */
export function displayName(user: User, account: Account | null): string {
	const meta: Record<string, unknown> = user.user_metadata;
	const fromDiscord =
		meta.custom_claims && typeof meta.custom_claims === 'object'
			? (meta.custom_claims as Record<string, unknown>).global_name
			: null;
	for (const name of [account?.discord_name, fromDiscord, meta.full_name, meta.name])
		if (typeof name === 'string' && name.trim()) return name.trim();
	return 'Driver';
}

export async function accountFor(
	supabase: SupabaseClient<Database>,
	userId: string
): Promise<Account | null> {
	const { data } = await supabase.from('accounts').select('*').eq('user_id', userId).maybeSingle();
	return data;
}

let admin: SupabaseClient<Database> | null = null;

/** Service-role client: only for writing a Steam link that Steam has confirmed. */
export function adminClient(): SupabaseClient<Database> | null {
	if (!SUPABASE_SERVICE_ROLE_KEY) return null;
	admin ??= createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
		auth: { persistSession: false, autoRefreshToken: false }
	});
	return admin;
}
