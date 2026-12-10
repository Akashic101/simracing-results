// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from '#lib/database.types.ts';

declare global {
	namespace App {
		// interface Error {}
		interface Session {
			user: User;
			/** Created by the database when the user first signs in with Discord. */
			account: Database['public']['Tables']['accounts']['Row'] | null;
		}
		interface Locals {
			/** Acts as the visitor (their session cookies), for auth and their own rows. */
			supabase: SupabaseClient<Database>;
			/** The signed-in user, checked with Supabase Auth on first use; null when signed out. */
			session: () => Promise<Session | null>;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
