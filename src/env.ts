import { defineEnvVars } from '@sveltejs/kit/env';

function url(value: string | undefined) {
	if (!value) throw new Error('is required (Supabase project URL, e.g. https://xyz.supabase.co)');
	return new URL(value).toString().replace(/\/$/, '');
}

export const variables = defineEnvVars({
	SUPABASE_URL: {
		description: 'Supabase project URL (Project Settings -> Data API)',
		schema: url
	},
	SUPABASE_ANON_KEY: {
		description:
			'Supabase publishable / anon key. Read-only thanks to row level security; never use the service-role key here.'
	},
	SUPABASE_SERVICE_ROLE_KEY: {
		description:
			'Supabase secret / service-role key. Server only, used for one thing: saving a Steam link after Steam confirmed it. Without it, linking Steam is switched off.',
		schema: (value) => value?.trim() || undefined
	}
});
