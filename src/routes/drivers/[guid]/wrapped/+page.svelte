<script lang="ts">
	import { page } from '$app/state';
	import WrappedStory from '#lib/components/WrappedStory.svelte';
	import { driverHref, wrappedHref } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const title = $derived(`${data.name}'s ${data.year} · Syndicate Wrapped`);
	const description = $derived(
		`${data.name}'s year of racing with Syndicate Motorsport, in ${data.cards.length} cards.`
	);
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
	<h1 class="mt-3 display text-4xl sm:text-6xl">{data.name}'s {data.year}</h1>

	<div class="mt-10">
		<WrappedStory cards={data.cards} title="{data.name}'s Wrapped {data.year}" />
	</div>

	<div class="mt-12 flex flex-wrap justify-center gap-3">
		<a
			href={driverHref(data.guid)}
			class="inline-flex min-h-11 items-center rounded-md border border-input px-5 font-bold hover:border-primary"
		>
			{data.name}'s profile
		</a>
		<a
			href={wrappedHref()}
			class="inline-flex min-h-11 items-center rounded-md bg-primary px-5 font-bold text-primary-foreground hover:bg-primary/90"
		>
			See your own Wrapped
		</a>
	</div>
</div>
