<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import SectionTitle from '#lib/components/SectionTitle.svelte';
	import { day, number } from '#lib/format.ts';
	import { driverHref, eventsHref } from '#lib/links.ts';
	import { getTrackNames } from '#lib/tracks.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const trackNames = getTrackNames();
	const tracks = $derived(trackNames());
	const c = $derived(data.championship);
	const hasPoints = $derived(!!c.points?.length);

	const STATUS = {
		upcoming: 'Coming up',
		signup: 'Sign-ups open',
		running: 'Running',
		finished: 'Finished'
	} as const;
</script>

<svelte:head><title>{c.name} · Championships · Syndicate Motorsport</title></svelte:head>

<a
	href={eventsHref()}
	class="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
>
	<ArrowLeftIcon class="size-3.5" />Events &amp; leagues
</a>

<header class="mb-12 max-w-3xl">
	<p class="eyebrow text-primary">
		{STATUS[c.status as keyof typeof STATUS] ?? c.status} · season {c.season}
	</p>
	<h1 class="mt-3 display text-4xl sm:text-5xl">{c.name}</h1>
	<p class="mt-3 text-muted-foreground">
		{#if c.start_date}{day(c.start_date)}{#if c.end_date}
				– {day(c.end_date)}{/if}{/if}{#if c.round_count}
			· {c.round_count} rounds{/if}
	</p>
	{#if c.description}<p class="mt-4 text-lg text-muted-foreground">{c.description}</p>{/if}
	<div class="mt-6 flex flex-wrap gap-3">
		{#if c.sign_up_url && c.status !== 'finished' && c.status !== 'running'}
			<a
				href={c.sign_up_url}
				rel="external noopener"
				class="inline-flex min-h-11 items-center rounded-md bg-primary px-5 font-bold text-primary-foreground hover:bg-primary/90"
			>
				Sign up
			</a>
		{/if}
		{#if c.info_url}
			<a
				href={c.info_url}
				rel="external noopener"
				class="inline-flex min-h-11 items-center rounded-md border border-input px-5 font-bold hover:border-primary"
			>
				Rules &amp; info
			</a>
		{/if}
	</div>
</header>

<div class="grid gap-14 lg:grid-cols-[minmax(0,1fr)_360px]">
	<div class="min-w-0 space-y-14">
		<section aria-labelledby="standings">
			<SectionTitle id="standings" title="Driver standings" />
			{#if data.standings.length}
				<div class="overflow-x-auto rounded-lg border bg-card">
					<table class="w-full text-sm">
						<thead>
							<tr class="text-left text-xs tracking-widest text-muted-foreground uppercase">
								<th class="px-4 py-3 font-bold">Pos</th>
								<th class="px-4 py-3 font-bold">Driver</th>
								<th class="px-4 py-3 font-bold">Team</th>
								<th class="px-4 py-3 text-right font-bold">Starts</th>
								<th class="px-4 py-3 text-right font-bold">Wins</th>
								<th class="px-4 py-3 text-right font-bold">Podiums</th>
								{#if hasPoints}<th class="px-4 py-3 text-right font-bold">Points</th>{/if}
							</tr>
						</thead>
						<tbody>
							{#each data.standings as s (s.driver_guid)}
								<tr class="border-t">
									<td class={['px-4 py-3 display num', s.standing === 1 && 'text-primary']}>
										{s.standing}
									</td>
									<td class="px-4 py-3">
										{#if s.driver_guid}<a
												class="font-semibold hover:text-primary"
												href={driverHref(s.driver_guid)}
											>
												{s.driver_name}
											</a>{:else}{s.driver_name}{/if}
									</td>
									<td class="px-4 py-3 text-muted-foreground">{s.team_name ?? ''}</td>
									<td class="px-4 py-3 text-right num">{s.starts}</td>
									<td class="px-4 py-3 text-right num">{s.wins}</td>
									<td class="px-4 py-3 text-right num">{s.podiums}</td>
									{#if hasPoints}<td class="px-4 py-3 text-right font-bold num">
											{number(s.points)}
										</td>{/if}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				{#if !hasPoints}<p class="mt-2 text-xs text-muted-foreground">
						No points system recorded for this championship: ranked by wins, then podiums.
					</p>{/if}
			{:else}
				<p class="text-muted-foreground">
					No results yet. Standings appear as soon as the first round is raced.
				</p>
			{/if}
		</section>

		{#if data.teams.length}
			<section aria-labelledby="teams">
				<SectionTitle id="teams" title="Team standings" />
				<p class="-mt-3 mb-4 text-sm text-muted-foreground">
					Teams as entered for this championship.
				</p>
				<ol class="divide-y rounded-lg border bg-card">
					{#each data.teams as t (t.team_name)}
						<li class="flex items-center gap-4 px-4 py-3">
							<span class="w-8 display num">{t.standing}</span>
							<span class="flex-1 font-semibold">{t.team_name}</span>
							<span class="text-sm text-muted-foreground">{t.drivers} drivers · {t.wins} wins</span>
							{#if hasPoints}<span class="w-16 text-right font-bold num">
									{number(t.points)}
								</span>{/if}
						</li>
					{/each}
				</ol>
			</section>
		{/if}
	</div>

	<aside>
		<section aria-labelledby="rounds" class="rounded-lg border bg-card p-5">
			<h2 id="rounds" class="mb-3 eyebrow">Rounds</h2>
			{#if data.rounds.length}
				<ol class="divide-y">
					{#each data.rounds as r (r.number)}
						<li class="py-3">
							<p class="text-xs font-bold text-primary uppercase">
								Round {r.number} · {day(r.date)}
							</p>
							<p class="font-semibold">{tracks.label(r.track, r.config)}</p>
							{#if r.winners.length}
								<p class="text-sm text-muted-foreground">
									Won by {#each r.winners as w, i (i)}{i ? ', ' : ''}<a
											class="hover:text-foreground"
											href={driverHref(w.guid)}
										>
											{w.name}
										</a>{/each}
								</p>
							{/if}
						</li>
					{/each}
				</ol>
			{:else}
				<p class="text-sm text-muted-foreground">No rounds raced yet.</p>
			{/if}
		</section>
	</aside>
</div>
