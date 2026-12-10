<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';

	let { label, value, hint }: { label: string; value: string | number; hint?: string } = $props();
</script>

<Card.Root size="sm" class="gap-1">
	<Card.Content>
		<div class="text-xs font-medium text-muted-foreground">{label}</div>
		<div class="mt-1 text-2xl font-semibold tracking-tight num">{value}</div>
		{#if hint}<div class="mt-0.5 text-xs text-muted-foreground">{hint}</div>{/if}
	</Card.Content>
</Card.Root>
