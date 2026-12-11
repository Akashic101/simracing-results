<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import { day } from '#lib/format.ts';
	import { site } from '#lib/site.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const errors: Record<string, string> = {
		discord: "Signing in with Discord didn't work. Please try again.",
		access_denied: 'Signing in with Discord was cancelled.',
		'signed-out': 'You were signed out while linking Steam. Sign in and try again.',
		'no-account':
			"Your account isn't set up yet. Sign out and in again; if that doesn't help, tell us on Discord.",
		'steam-off': "Linking Steam isn't switched on yet. Please try again later.",
		'steam-expired': 'That Steam sign-in took too long or came from another tab. Please try again.',
		'steam-cancelled': 'Linking Steam was cancelled.',
		steam: "Steam couldn't confirm the sign-in. Please try again.",
		'steam-down': "Steam didn't answer. Please try again in a few minutes.",
		'steam-taken':
			'That Steam account is already linked to another Discord account. If it is yours, ask an admin on Discord.',
		'steam-save': 'Steam confirmed it, but saving the link failed. Please try again.'
	};

	const error = $derived.by(() => {
		const code = page.url.searchParams.get('error');
		return code ? (errors[code] ?? errors.discord) : null;
	});
	const linked = $derived(page.url.searchParams.has('linked'));

	const linkedVia: Record<string, string> = {
		steam_openid: 'signed in with Steam',
		legacy: 'carried over from the old site',
		admin: 'set by an admin'
	};

	const button =
		'inline-flex min-h-11 items-center justify-center rounded-md px-5 font-bold disabled:cursor-not-allowed disabled:opacity-50';
</script>

<svelte:head>
	<title>{data.signedIn ? 'Your account' : 'Sign in'} · Syndicate Motorsport</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-2xl">
	<p class="eyebrow text-primary">Account</p>
	<h1 class="mt-3 display text-4xl sm:text-5xl">{data.signedIn ? 'Your account' : 'Sign in'}</h1>

	{#if error}
		<p
			role="alert"
			class="mt-6 flex gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4"
		>
			<CircleAlertIcon class="mt-0.5 size-5 shrink-0 text-destructive" />{error}
		</p>
	{:else if linked}
		<p role="status" class="mt-6 flex gap-3 rounded-lg border border-primary/50 bg-primary/10 p-4">
			<CircleCheckIcon class="mt-0.5 size-5 shrink-0 text-primary" />Steam is linked. Your results
			are now yours.
		</p>
	{/if}

	{#if !data.signedIn}
		<p class="mt-4 text-lg text-muted-foreground">
			Sign in with the Discord account you use on our server. Then link your Steam account once, so
			the site knows which results are yours.
		</p>
		<form method="POST" action={resolve('/auth/discord')} class="mt-8">
			<!-- /auth/discord only follows same-site paths (safeNext). -->
			<input
				type="hidden"
				name="next"
				value={page.url.searchParams.get('next') ?? resolve('/account')}
			/>
			<button class={[button, 'bg-[#5865F2] text-white hover:bg-[#4752c4]']}>
				Sign in with Discord
			</button>
		</form>
		<p class="mt-4 text-sm text-muted-foreground">
			Not on our Discord yet?
			<a href={site.discordInvite} rel="external noopener" class="text-primary hover:underline">
				Join the grid
			</a>
		</p>
	{:else}
		<section aria-labelledby="discord" class="mt-8 rounded-lg border bg-card p-6">
			<h2 id="discord" class="eyebrow text-muted-foreground">Discord</h2>
			<div class="mt-4 flex flex-wrap items-center gap-4">
				{#if data.avatarUrl}
					<img src={data.avatarUrl} alt="" class="size-12 rounded-full" width="48" height="48" />
				{/if}
				<p class="flex-1 text-lg font-bold">{data.name}</p>
				<form method="POST" action={resolve('/auth/signout')}>
					<button class={[button, 'border border-input hover:border-primary']}>Sign out</button>
				</form>
			</div>
		</section>

		<section aria-labelledby="steam" class="mt-4 rounded-lg border bg-card p-6">
			<h2 id="steam" class="eyebrow text-muted-foreground">Steam</h2>
			{#if data.steam}
				<p class="mt-4 text-lg">
					Linked to
					<a
						href="https://steamcommunity.com/profiles/{data.steam.guid}"
						rel="external noopener"
						class="font-bold text-primary hover:underline"
					>
						{data.steam.driverName ?? data.steam.guid}
					</a>
				</p>
				<p class="mt-1 text-sm text-muted-foreground">
					{linkedVia[data.steam.source ?? ''] ?? 'Linked'}{#if data.steam.linkedAt}
						· {day(data.steam.linkedAt)}{/if}. Wrong account? A link can only be changed by an
					admin, so ask on Discord.
				</p>
			{:else}
				<p class="mt-4">
					Link your Steam account once. It's how the site knows which results, Wrapped and settings
					are yours.
				</p>
				<p class="mt-2 text-sm text-muted-foreground">
					You sign in on Steam's own page. Steam only tells us your Steam ID; we never see your
					password.
				</p>
				<form method="POST" action={resolve('/auth/steam')} class="mt-6">
					<button
						class={[button, 'bg-primary text-primary-foreground hover:bg-primary/90']}
						disabled={!data.canLinkSteam || !data.hasAccount}
					>
						Link Steam account
					</button>
				</form>
				{#if !data.canLinkSteam}
					<p class="mt-2 text-sm text-muted-foreground">Linking Steam isn't switched on yet.</p>
				{/if}
			{/if}
		</section>
	{/if}
</div>
