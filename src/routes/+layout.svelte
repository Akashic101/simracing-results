<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/syndicate-logo.svg';
	import { page } from '$app/state';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import { CarNames, setCarNames } from '#lib/cars.ts';
	import { setTrackNames, TrackNames } from '#lib/tracks.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const trackNames = $derived(new TrackNames(data.trackInfo));
	setTrackNames(() => trackNames);
	const carNames = $derived(new CarNames(data.carNames));
	setCarNames(() => carNames);

	// The home page draws the header on top of its hero video and handles its own width.
	const home = $derived(page.route.id === '/');
</script>

<svelte:head>
	<link rel="icon" href={favicon} type="image/svg+xml" />
	<link rel="preload" href="/fonts/race-sport.woff2" as="font" type="font/woff2" crossorigin="" />
	<link rel="preload" href="/fonts/saira-latin.woff2" as="font" type="font/woff2" crossorigin="" />
</svelte:head>

<Tooltip.Provider delayDuration={200}>
	<a
		href="#main"
		class="sr-only z-50 rounded-md bg-primary px-4 py-2 font-bold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
	>
		Skip to content
	</a>
	<div class="relative flex min-h-screen flex-col">
		<SiteHeader overlay={home} />

		{#if home}
			<main id="main" class="flex-1">{@render children()}</main>
		{:else}
			<main id="main" class="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-8">
				{@render children()}
			</main>
		{/if}

		<SiteFooter />
	</div>
</Tooltip.Provider>
