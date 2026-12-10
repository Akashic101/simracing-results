<script lang="ts">
	import EmptyRow from '#lib/components/EmptyRow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import SessionBadge from '#lib/components/SessionBadge.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import TableCard from '#lib/components/TableCard.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { dateTime, day, lapTime, number } from '#lib/format.ts';
	import { driverHref, sessionHref, teamsHref } from '#lib/links.ts';
	import { getTrackNames } from '#lib/tracks.ts';
	import { getCarNames } from '#lib/cars.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const getCars = getCarNames();
	const carNames = $derived(getCars());
	const trackNames = getTrackNames();
	const tracks = $derived(trackNames());
	const t = $derived(data.team);
</script>

<svelte:head><title>{t.name} · Teams · Race Results</title></svelte:head>

<PageHeader
	back={{ href: teamsHref(), label: 'Teams' }}
	title={t.name}
	description="Active {day(t.first_date)} – {day(t.last_date)}"
/>

<section class="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-5">
	<StatCard label="Drivers" value={number(t.drivers)} />
	<StatCard label="Sessions" value={number(t.sessions)} />
	<StatCard label="Races" value={number(t.races)} />
	<StatCard label="Wins" value={number(t.wins)} />
	<StatCard label="Podiums" value={number(t.podiums)} />
</section>

<div class="grid gap-10 lg:grid-cols-5">
	<section class="min-w-0 lg:col-span-2">
		<h2 class="mb-3 text-lg font-semibold tracking-tight">Drivers</h2>
		<TableCard>
			<Table.Header>
				<Table.Row>
					<Table.Head>Driver</Table.Head>
					<Table.Head>With the team</Table.Head>
					<Table.Head class="text-right">Races</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.drivers as d (d.driver_guid)}
					<Table.Row>
						<Table.Cell>
							<a class="font-medium link" href={driverHref(d.driver_guid ?? '')}>{d.name}</a>
							{#if d.nation}<span class="ml-1 text-xs text-muted-foreground">{d.nation}</span>{/if}
						</Table.Cell>
						<Table.Cell class="text-xs text-muted-foreground num">
							{day(d.first_date)} – {day(d.last_date)}
						</Table.Cell>
						<Table.Cell class="text-right num">{number(d.races)}</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</TableCard>
	</section>

	<section class="min-w-0 lg:col-span-3">
		<h2 class="mb-3 text-lg font-semibold tracking-tight">Races &amp; qualifying</h2>
		<TableCard>
			<Table.Header>
				<Table.Row>
					<Table.Head>Date</Table.Head>
					<Table.Head>Type</Table.Head>
					<Table.Head>Track</Table.Head>
					<Table.Head>Driver · result</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.sessions as group (group.session.session_id)}
					{@const s = group.session}
					<Table.Row>
						<Table.Cell class="align-top text-muted-foreground num">
							<a class="link" href={sessionHref(group.serverSlug, s.file_name ?? '')}>
								{dateTime(s.date)}
							</a>
						</Table.Cell>
						<Table.Cell class="align-top">
							<SessionBadge type={s.type ?? ''} variant={s.variant} />
						</Table.Cell>
						<Table.Cell class="align-top font-medium">
							{tracks.label(s.track_name ?? '', s.track_config)}
						</Table.Cell>
						<Table.Cell>
							{#each group.drivers as e (e.driver_guid)}
								<div class="flex items-center gap-2">
									<span class="w-10 font-semibold num">
										{#if e.disqualified}<Badge variant="destructive">DSQ</Badge>
										{:else if e.position}P{e.position}{:else}–{/if}
									</span>
									<span>{e.driver_name}</span>
									<span class="text-xs text-muted-foreground">
										{carNames.get(e.car_model)} · {lapTime(e.best_lap_ms)}
									</span>
								</div>
							{/each}
						</Table.Cell>
					</Table.Row>
				{:else}
					<EmptyRow colspan={4} text="No races or qualifying sessions." />
				{/each}
			</Table.Body>
		</TableCard>
		{#if data.sessions.length >= 100}<p class="mt-2 text-xs text-muted-foreground">
				Showing the most recent sessions.
			</p>{/if}
	</section>
</div>
