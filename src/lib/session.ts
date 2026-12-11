/** What /auth/session tells the header about the visitor. */
export type SessionInfo =
	| { signedIn: false }
	| { signedIn: true; name: string; avatarUrl: string | null; steamGuid: string | null };
