<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import EmptyRow from '#lib/components/EmptyRow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import TableCard from '#lib/components/TableCard.svelte';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { day, number } from '#lib/format.ts';
	import { teamHref } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Row = (typeof data.teams)[number];
	type SortKey = 'name' | 'drivers' | 'sessions' | 'races' | 'wins' | 'podiums' | 'last_date';

	let q = $state('');
	let sortKey = $state<SortKey>('last_date');
	let ascending = $state(false);

	const columns: { key: SortKey; label: string; numeric?: boolean }[] = [
		{ key: 'name', label: 'Team' },
		{ key: 'drivers', label: 'Drivers', numeric: true },
		{ key: 'sessions', label: 'Sessions', numeric: true },
		{ key: 'races', label: 'Races', numeric: true },
		{ key: 'wins', label: 'Wins', numeric: true },
		{ key: 'podiums', label: 'Podiums', numeric: true },
		{ key: 'last_date', label: 'Last active', numeric: true }
	];

	function value(t: Row, key: SortKey): string | number {
		const v = t[key];
		return typeof v === 'number' ? v : (v ?? '');
	}

	const rows = $derived.by(() => {
		const needle = q.trim().toLowerCase();
		return data.teams
			.filter((t) => !needle || t.name.toLowerCase().includes(needle))
			.toSorted((a, b) => {
				const va = value(a, sortKey);
				const vb = value(b, sortKey);
				const c =
					typeof va === 'number' && typeof vb === 'number'
						? va - vb
						: String(va).localeCompare(String(vb));
				return ascending ? c : -c;
			});
	});

	function sortBy(key: SortKey) {
		if (sortKey === key) ascending = !ascending;
		else {
			sortKey = key;
			ascending = key === 'name';
		}
	}
</script>

<svelte:head><title>Teams · Race Results</title></svelte:head>

<PageHeader
	title="Teams"
	description="{data.teams
		.length} teams from the entry lists. Drivers can switch teams, so results count for the team a driver entered with in that session."
/>

<div class="relative mb-4 max-w-sm">
	<SearchIcon
		class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
	/>
	<Input
		type="search"
		class="pl-8"
		placeholder="Filter teams…"
		bind:value={q}
		aria-label="Filter teams"
	/>
</div>

<TableCard>
	<Table.Header>
		<Table.Row>
			{#each columns as c (c.key)}
				<Table.Head
					class={c.numeric ? 'text-right' : ''}
					aria-sort={sortKey === c.key ? (ascending ? 'ascending' : 'descending') : undefined}
				>
					<button
						class={sortKey === c.key
							? 'text-foreground'
							: 'text-muted-foreground hover:text-foreground'}
						onclick={() => sortBy(c.key)}
					>
						{c.label}{sortKey === c.key ? (ascending ? ' ↑' : ' ↓') : ''}
					</button>
				</Table.Head>
			{/each}
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each rows as t (t.team_key)}
			<Table.Row>
				<Table.Cell>
					<a class="font-medium link" href={teamHref(t.team_key)}>{t.name}</a>
				</Table.Cell>
				<Table.Cell class="text-right num">{number(t.drivers)}</Table.Cell>
				<Table.Cell class="text-right num">{number(t.sessions)}</Table.Cell>
				<Table.Cell class="text-right num">{number(t.races)}</Table.Cell>
				<Table.Cell class="text-right num">{number(t.wins)}</Table.Cell>
				<Table.Cell class="text-right num">{number(t.podiums)}</Table.Cell>
				<Table.Cell class="text-right text-muted-foreground num">{day(t.last_date)}</Table.Cell>
			</Table.Row>
		{:else}
			<EmptyRow colspan={7} text="No teams match." />
		{/each}
	</Table.Body>
</TableCard>
