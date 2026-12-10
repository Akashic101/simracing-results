<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import CarIcon from '@lucide/svelte/icons/car';
	import FlagIcon from '@lucide/svelte/icons/flag';
	import MapIcon from '@lucide/svelte/icons/map';
	import ServerIcon from '@lucide/svelte/icons/server';
	import ShieldIcon from '@lucide/svelte/icons/shield';
	import UsersIcon from '@lucide/svelte/icons/users';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
	import {
		carsHref,
		driversHref,
		serversHref,
		sessionsHref,
		teamsHref,
		tracksHref
	} from '#lib/links.ts';
	import { CarNames, setCarNames } from '#lib/cars.ts';
	import { setTrackNames, TrackNames } from '#lib/tracks.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const trackNames = $derived(new TrackNames(data.trackInfo));
	setTrackNames(() => trackNames);
	const carNames = $derived(new CarNames(data.carNames));
	setCarNames(() => carNames);

	const nav = [
		{ href: sessionsHref(), label: 'Sessions', icon: FlagIcon },
		{ href: driversHref(), label: 'Drivers', icon: UsersIcon },
		{ href: teamsHref(), label: 'Teams', icon: ShieldIcon },
		{ href: tracksHref(), label: 'Tracks', icon: MapIcon },
		{ href: carsHref(), label: 'Cars', icon: CarIcon },
		{ href: serversHref(), label: 'Servers', icon: ServerIcon }
	];

	function active(href: string) {
		const path = page.url.pathname;
		return href === sessionsHref()
			? path === href || path.startsWith(href + 'sessions')
			: path.startsWith(href);
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<Tooltip.Provider delayDuration={200}>
	<div class="flex min-h-screen flex-col">
		<header class="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl">
			<div class="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
				<a href={sessionsHref()} class="flex items-center gap-2.5 font-semibold tracking-tight">
					<span
						class="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-[0_0_20px_-4px] shadow-primary/60"
					>
						<FlagIcon class="size-4" />
					</span>
					<span class="hidden sm:inline">Race Results</span>
				</a>
				<nav class="-mx-1 flex gap-0.5 overflow-x-auto text-sm">
					{#each nav as item (item.href)}
						{@const Icon = item.icon}
						<a
							href={item.href}
							class={[
								'flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap transition-colors',
								active(item.href)
									? 'bg-secondary text-foreground'
									: 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
							]}
							aria-current={active(item.href) ? 'page' : undefined}
						>
							<Icon class="size-4 opacity-70" />{item.label}
						</a>
					{/each}
				</nav>
			</div>
		</header>

		<main class="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
			{@render children()}
		</main>

		<footer class="border-t py-6 text-center text-xs text-muted-foreground">
			Data from Assetto Corsa Server Manager result files · updated hourly
		</footer>
	</div>
</Tooltip.Provider>
