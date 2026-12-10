<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { sessionLabel } from '#lib/format.ts';

	let { type, variant = null }: { type: string; variant?: string | null } = $props();
</script>

{#if variant === 'time-attack'}
	<Badge variant="outline" class="text-muted-foreground">{sessionLabel(type, variant)}</Badge>
{:else if type === 'RACE'}
	<Badge>{sessionLabel(type, variant)}</Badge>
{:else if type === 'QUALIFY'}
	<Badge variant="secondary">{sessionLabel(type, variant)}</Badge>
{:else}
	<Badge variant="outline">{sessionLabel(type, variant)}</Badge>
{/if}
