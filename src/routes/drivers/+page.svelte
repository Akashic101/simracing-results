<script lang="ts">
	import { goto } from '$app/navigation';
	import SearchIcon from '@lucide/svelte/icons/search';
	import EmptyRow from '#lib/components/EmptyRow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Pagination from '#lib/components/Pagination.svelte';
	import TableCard from '#lib/components/TableCard.svelte';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { day, number } from '#lib/format.ts';
	import { driverHref, driversHref } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const columns = [
		{ key: 'sessions', label: 'Sessions' },
		{ key: 'races', label: 'Races' },
		{ key: 'wins', label: 'Wins' },
		{ key: 'podiums', label: 'Podiums' },
		{ key: 'laps', label: 'Laps' },
		{ key: 'last_seen', label: 'Last seen' }
	] as const;
</script>

<svelte:head><title>Drivers · Race Results</title></svelte:head>

<PageHeader
	title="Drivers"
	description="{number(data.total)} drivers, combined across all servers"
/>

<form
	class="mb-4"
	onsubmit={(e) => {
		e.preventDefault();
		const value = new FormData(e.currentTarget).get('q');
		const q = typeof value === 'string' ? value.trim() : '';
		void goto(driversHref({ q, sort: data.sort }), { reset: false });
	}}
>
	<div class="relative max-w-sm">
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
		/>
		<Input
			name="q"
			type="search"
			class="pl-8"
			placeholder="Search drivers… (Enter)"
			value={data.q}
			aria-label="Driver name"
		/>
	</div>
</form>

<TableCard>
	<Table.Header>
		<Table.Row>
			<Table.Head>Driver</Table.Head>
			{#each columns as c (c.key)}
				<Table.Head class="text-right" aria-sort={data.sort === c.key ? 'descending' : undefined}>
					<a
						href={driversHref({ q: data.q, sort: c.key })}
						class={data.sort === c.key
							? 'text-foreground'
							: 'text-muted-foreground hover:text-foreground'}
					>
						{c.label}{data.sort === c.key ? ' ↓' : ''}
					</a>
				</Table.Head>
			{/each}
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each data.drivers as d (d.guid)}
			<Table.Row>
				<Table.Cell>
					<a class="font-medium link" href={driverHref(d.guid ?? '')}>{d.name}</a>
					{#if d.nation}<span class="ml-1 text-xs text-muted-foreground">{d.nation}</span>{/if}
				</Table.Cell>
				<Table.Cell class="text-right num">{number(d.sessions)}</Table.Cell>
				<Table.Cell class="text-right num">{number(d.races)}</Table.Cell>
				<Table.Cell class="text-right num">{number(d.wins)}</Table.Cell>
				<Table.Cell class="text-right num">{number(d.podiums)}</Table.Cell>
				<Table.Cell class="text-right num">{number(d.laps)}</Table.Cell>
				<Table.Cell class="text-right text-muted-foreground num">{day(d.last_seen)}</Table.Cell>
			</Table.Row>
		{:else}
			<EmptyRow colspan={7} text="No drivers found." />
		{/each}
	</Table.Body>
</TableCard>

<Pagination
	page={data.page}
	pageSize={data.pageSize}
	total={data.total}
	href={(p: number) => driversHref({ q: data.q, sort: data.sort, page: p > 1 ? p : null })}
/>
