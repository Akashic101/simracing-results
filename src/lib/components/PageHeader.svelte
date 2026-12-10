<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ResolvedPathname } from '$app/types';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';

	let {
		title,
		description,
		back,
		eyebrow,
		actions,
		children
	}: {
		title: Snippet | string;
		description?: Snippet | string;
		back?: { href: ResolvedPathname; label: string };
		eyebrow?: Snippet;
		actions?: Snippet;
		children?: Snippet;
	} = $props();
</script>

<header class="mb-8">
	{#if back}
		<a
			href={back.href}
			class="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
		>
			<ArrowLeftIcon class="size-3.5" />{back.label}
		</a>
	{/if}
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div class="min-w-0">
			{#if eyebrow}<div class="mb-2 flex flex-wrap items-center gap-2">
					{@render eyebrow()}
				</div>{/if}
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
				{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
			</h1>
			{#if description}
				<p class="mt-1.5 text-sm text-muted-foreground">
					{#if typeof description === 'string'}{description}{:else}{@render description()}{/if}
				</p>
			{/if}
		</div>
		{#if actions}<div class="flex flex-wrap gap-2">{@render actions()}</div>{/if}
	</div>
	{@render children?.()}
</header>
