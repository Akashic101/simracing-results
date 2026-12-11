<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import RadioIcon from '@lucide/svelte/icons/radio';
	import { liveOrder, timeLeft, type LiveServer } from '#lib/live.ts';
	import { getTrackNames } from '#lib/tracks.ts';

	/** "Live on the servers": what each server runs now, asked every minute while visible. */
	const trackNames = getTrackNames();
	const tracks = $derived(trackNames());

	let servers = $state<LiveServer[] | null>(null);
	let now = $state(Date.now());

	async function refresh() {
		if (document.visibilityState !== 'visible') return;
		const list = await fetch(resolve('/live'))
			.then((r) => (r.ok ? (r.json() as Promise<LiveServer[]>) : null))
			.catch(() => null);
		if (list) servers = liveOrder(list);
		now = Date.now();
	}

	onMount(() => {
		void refresh();
		const timer = setInterval(() => void refresh(), 60_000);
		const onVisible = () => void refresh();
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', onVisible);
		};
	});

	const active = $derived((servers ?? []).filter((s) => s.drivers.length > 0));
	const quiet = $derived((servers ?? []).filter((s) => s.drivers.length === 0));
	const onTrack = $derived(active.reduce((n, s) => n + s.drivers.length, 0));
	// Our track names when we know the track, else the name the server reports.
	const label = (s: LiveServer) =>
		tracks.get(s.track, s.trackConfig).name === s.track && s.trackName
			? s.trackName
			: tracks.label(s.track, s.trackConfig);
</script>

{#if servers?.length}
	<section aria-labelledby="live">
		<div class="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2">
			<h2 id="live" class="flex items-center gap-2 eyebrow">
				{#if active.length}
					<span class="relative flex size-2.5" aria-hidden="true">
						<span
							class="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 motion-reduce:hidden"
						></span>
						<span class="relative inline-flex size-2.5 rounded-full bg-primary"></span>
					</span>
				{:else}<RadioIcon class="size-4" aria-hidden="true" />{/if}
				Live on the servers
			</h2>
			<span aria-hidden="true" class="h-px min-w-8 flex-1 bg-border"></span>
			<span class="text-sm text-muted-foreground" aria-live="polite">
				{onTrack
					? `${onTrack} ${onTrack === 1 ? 'driver' : 'drivers'} on track`
					: 'Nobody on track right now'}
			</span>
		</div>

		{#if active.length}
			<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each active as s (s.slug)}
					{@const left = timeLeft(s.endsAt, now)}
					<li class="rounded-lg border border-primary/60 bg-card p-5">
						<p class="eyebrow text-primary">
							{[s.session, s.laps ? `${s.laps} laps` : left].filter(Boolean).join(' · ')}
						</p>
						<p class="mt-2 text-lg font-bold">{label(s)}</p>
						<p class="text-sm text-muted-foreground">{s.name}</p>
						<p class="mt-3 text-sm">
							<strong>{s.drivers.length}</strong>
							{s.drivers.length === 1 ? 'driver' : 'drivers'}:
							{s.drivers
								.slice(0, 4)
								.map((d) => d.name)
								.join(', ')}{s.drivers.length > 4 ? ` +${s.drivers.length - 4}` : ''}
						</p>
					</li>
				{/each}
			</ul>
		{/if}

		{#if quiet.length}
			<ul class={['flex flex-wrap gap-2 text-sm', active.length && 'mt-4']}>
				{#each quiet as s (s.slug)}
					<li class="rounded-md border bg-card px-3 py-2">
						<span class="font-semibold">{label(s)}</span>
						<span class="text-muted-foreground"> · {s.session} · {s.name}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}
