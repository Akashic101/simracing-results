<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';

	let { children, class: className = '' }: { children: Snippet; class?: string } = $props();
</script>

<Card.Root class={`overflow-hidden py-0 ${className}`}>
	<Table.Root class="[&_td]:px-3 [&_th]:px-3">
		{@render children()}
	</Table.Root>
</Card.Root>
