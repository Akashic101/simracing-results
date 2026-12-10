import postgres, { type Sql } from 'postgres';

/**
 * Parses a Postgres URL by hand so a password containing URL-special characters still
 * works, and keeps credentials out of error messages.
 */
const safeDecode = (s: string) => {
	try {
		return decodeURIComponent(s);
	} catch {
		return s;
	}
};

export function connectUrl(name: string, url: string | undefined): Sql {
	if (!url) throw new Error(`${name} is not set (see .env.example)`);
	const m = /^postgres(?:ql)?:\/\/([^:]+):(.*)@([^@:/]+)(?::(\d+))?\/([^?]+)/.exec(url);
	if (!m) throw new Error(`${name} is not a postgresql://user:password@host:port/db URL`);
	const [, username, password, host, port, database] = m as unknown as [
		string,
		string,
		string,
		string,
		string | undefined,
		string
	];
	const local = host === '127.0.0.1' || host === 'localhost';
	return postgres({
		username: safeDecode(username),
		password: safeDecode(password),
		host,
		port: Number(port ?? 5432),
		database,
		ssl: local ? false : 'require',
		prepare: false,
		max: 4,
		connection: { application_name: 'wrapped', default_transaction_read_only: true },
		onnotice: () => {}
	});
}

/** Removes the password from an error message before it is printed. */
export function redact(message: string, ...urls: (string | undefined)[]): string {
	let out = message;
	for (const url of urls) {
		const pw = url && /^postgres(?:ql)?:\/\/[^:]+:(.*)@[^@]+$/.exec(url)?.[1];
		if (pw) out = out.replaceAll(pw, '***').replaceAll(safeDecode(pw), '***');
	}
	return out.replace(/postgres(ql)?:\/\/\S+/g, 'postgresql://***');
}
