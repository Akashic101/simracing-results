<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import WrappedStory from '#lib/components/WrappedStory.svelte';
	import { driverHref, wrappedHref } from '#lib/links.ts';
	import { clientSession } from '#lib/session-client.ts';
	import { downloadName } from '#lib/wrapped.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// The page is cached as the same page for everyone, so whether it's the visitor's own
	// Wrapped is asked by the browser.
	let mine = $state(false);
	onMount(() => {
		void clientSession().then((s) => (mine = s.signedIn && s.steamGuid === data.guid));
	});

	const cards = $derived(
		mine
			? data.cards.map((c) => ({
					...c,
					download: c.src,
					downloadName: downloadName(data.year, c.name)
				}))
			: data.cards
	);

	const title = $derived(`${data.name}'s ${data.year} · Syndicate Wrapped`);
	const description = $derived(
		`${data.name}'s year of racing with Syndicate Motorsport, in ${data.cards.length} cards.`
	);
	const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 font-bold';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={page.url.origin + page.url.pathname} />
	{#if data.share}
		<meta property="og:image" content={new URL(data.share.src, page.url.origin).href} />
		<meta property="og:image:width" content={String(data.share.width)} />
		<meta property="og:image:height" content={String(data.share.height)} />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
</svelte:head>

<div class="mx-auto max-w-3xl">
	<p class="eyebrow text-primary">Syndicate Wrapped</p>
	<h1 class="mt-3 display text-4xl sm:text-6xl">
		{mine ? 'Your' : `${data.name}'s`}
		{data.year}
	</h1>
	{#if mine}
		<p class="mt-4 text-lg text-muted-foreground">
			This is your shared Wrapped: anyone with this link sees these cards.
		</p>
	{/if}

	<div class="mt-10">
		<WrappedStory {cards} title="{mine ? 'Your' : `${data.name}'s`} Wrapped {data.year}" />
	</div>

	<div class="mt-12 flex flex-wrap justify-center gap-3">
		<a href={driverHref(data.guid)} class={[button, 'border border-input hover:border-primary']}>
			{mine ? 'Your profile' : `${data.name}'s profile`}
		</a>
		{#if mine}
			{#if data.share}
				<a
					href={data.share.src}
					download={downloadName(data.year, data.share.name)}
					class={[button, 'border border-input hover:border-primary']}
				>
					<DownloadIcon class="size-4" />Share picture
				</a>
			{/if}
			<a
				href={wrappedHref()}
				class={[button, 'bg-primary text-primary-foreground hover:bg-primary/90']}
			>
				Sharing settings
			</a>
		{:else}
			<a
				href={wrappedHref()}
				class={[button, 'bg-primary text-primary-foreground hover:bg-primary/90']}
			>
				See your own Wrapped
			</a>
		{/if}
	</div>
</div>
