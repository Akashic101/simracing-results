<script lang="ts">
	import EmptyRow from '#lib/components/EmptyRow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import SessionBadge from '#lib/components/SessionBadge.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import TableCard from '#lib/components/TableCard.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { day, dateTime, lapTime, number } from '#lib/format.ts';
	import { driversHref, sessionHref, teamHref, trackHref } from '#lib/links.ts';
	import { teamKey } from '#lib/teams.ts';
	import { getTrackNames } from '#lib/tracks.ts';
	import { getCarNames } from '#lib/cars.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const getCars = getCarNames();
	const carNames = $derived(getCars());
	const trackNames = getTrackNames();
	const tracks = $derived(trackNames());
	const d = $derived(data.driver);

	const tiles = $derived([
		{ label: 'Sessions', value: number(d.sessions) },
		{ label: 'Races', value: number(d.races) },
		{ label: 'Wins', value: number(d.wins) },
		{ label: 'Podiums', value: number(d.podiums) },
		{ label: 'Poles', value: number(d.poles) },
		{ label: 'Laps', value: number(d.laps) },
		{
			label: 'Clean laps',
			value: d.laps ? `${Math.round(((d.clean_laps ?? 0) / d.laps) * 100)}%` : '–'
		},
		{ label: 'Car contacts', value: number(d.car_collisions) }
	]);

	let showAllBests = $state(false);
	const bests = $derived(showAllBests ? data.personalBests : data.personalBests.slice(0, 15));
</script>

<svelte:head><title>{d.name} · Drivers · Race Results</title></svelte:head>

<PageHeader back={{ href: driversHref(), label: 'Drivers' }}>
	{#snippet title()}
		{d.name}
		{#if d.nation}<span class="ml-2 text-lg font-normal text-muted-foreground">
				{d.nation}
			</span>{/if}
	{/snippet}
	{#snippet description()}
		Active {day(d.first_seen)} – {day(d.last_seen)}{#if data.serverNames.length}&nbsp;· {data.serverNames.join(
				', '
			)}{/if}
	{/snippet}
	{#if data.recentTeams.length}
		<div class="mt-3 flex flex-wrap items-center gap-1.5">
			<span class="text-xs text-muted-foreground">
				{data.recentTeams.length > 1 ? 'Recent teams' : 'Recent team'}:
			</span>
			{#each data.recentTeams as t (t.team_key)}
				<Badge variant="secondary" href={teamHref(t.team_key ?? '')}>{t.team}</Badge>
			{/each}
		</div>
	{/if}
</PageHeader>

<section class="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
	{#each tiles as t (t.label)}
		<StatCard label={t.label} value={t.value} />
	{/each}
</section>

<div class="mb-10 grid gap-10 lg:grid-cols-2">
	<section class="min-w-0">
		<h2 class="mb-3 text-lg font-semibold tracking-tight">Teams</h2>
		<TableCard>
			<Table.Header>
				<Table.Row>
					<Table.Head>Team</Table.Head>
					<Table.Head>Period</Table.Head>
					<Table.Head class="text-right">Sessions</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.teamHistory as t (t.team_key)}
					<Table.Row>
						<Table.Cell class="max-w-44 truncate">
							<a class="font-medium link" href={teamHref(t.team_key ?? '')}>{t.team}</a>
						</Table.Cell>
						<Table.Cell class="text-xs text-muted-foreground num">
							{day(t.first_date)} – {day(t.last_date)}
						</Table.Cell>
						<Table.Cell class="text-right num">{number(t.sessions)}</Table.Cell>
					</Table.Row>
				{:else}
					<EmptyRow colspan={3} text="Never entered with a team." />
				{/each}
			</Table.Body>
		</TableCard>
	</section>

	<section class="min-w-0">
		<h2 class="mb-3 text-lg font-semibold tracking-tight">Personal bests</h2>
		<TableCard>
			<Table.Header>
				<Table.Row>
					<Table.Head>Track · car</Table.Head><Table.Head class="text-right">Best lap</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each bests as b (`${b.track_name}|${b.track_config}|${b.car_model}`)}
					<Table.Row>
						<Table.Cell>
							<a
								class="font-medium link"
								href={trackHref(b.track_name ?? '', { config: b.track_config, car: b.car_model })}
							>
								{tracks.label(b.track_name ?? '', b.track_config)}
							</a>
							<div class="text-xs text-muted-foreground">
								{carNames.get(b.car_model)} · {day(b.date)}
							</div>
						</Table.Cell>
						<Table.Cell class="text-right num">{lapTime(b.lap_time_ms)}</Table.Cell>
					</Table.Row>
				{:else}
					<EmptyRow colspan={2} text="No clean laps recorded." />
				{/each}
			</Table.Body>
		</TableCard>
		{#if data.personalBests.length > 15}
			<Button variant="ghost" size="sm" class="mt-2" onclick={() => (showAllBests = !showAllBests)}>
				{showAllBests ? 'Show fewer' : `Show all ${data.personalBests.length}`}
			</Button>
		{/if}
	</section>
</div>

<section class="min-w-0">
	<h2 class="mb-3 text-lg font-semibold tracking-tight">Recent sessions</h2>
	<TableCard>
		<Table.Header>
			<Table.Row>
				<Table.Head>Date</Table.Head>
				<Table.Head>Type</Table.Head>
				<Table.Head>Track · car</Table.Head>
				<Table.Head>Team</Table.Head>
				<Table.Head class="text-right">Pos</Table.Head>
				<Table.Head class="text-right">Best lap</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each data.sessions as s (s.id)}
				{@const r = s.results[0]}
				{@const tk = teamKey(s.team)}
				<Table.Row>
					<Table.Cell class="text-muted-foreground num">
						<a class="link" href={sessionHref(s.server.slug, s.file_name)}>{dateTime(s.date)}</a>
					</Table.Cell>
					<Table.Cell><SessionBadge type={s.type} variant={s.variant} /></Table.Cell>
					<Table.Cell>
						<div class="font-medium">{tracks.label(s.track_name, s.track_config)}</div>
						<div class="text-xs text-muted-foreground">{carNames.get(r?.car_model)}</div>
					</Table.Cell>
					<Table.Cell class="max-w-40 truncate text-muted-foreground">
						{#if tk}<a class="hover:text-foreground" href={teamHref(tk)}>{s.team}</a>{/if}
					</Table.Cell>
					<Table.Cell class="text-right num">
						{#if r?.disqualified}<Badge variant="destructive">DSQ</Badge>
						{:else}{r?.position ?? '–'}<span class="text-muted-foreground">
								/{s.driver_count}
							</span>{/if}
					</Table.Cell>
					<Table.Cell class="text-right num">{lapTime(r?.best_lap_ms)}</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</TableCard>
	{#if data.sessions.length === 100}<p class="mt-2 text-xs text-muted-foreground">
			Showing the latest 100 sessions.
		</p>{/if}
</section>
