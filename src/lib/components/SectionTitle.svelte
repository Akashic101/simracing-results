<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ResolvedPathname } from '$app/types';

	/** Small uppercase section heading with a rule and an optional link on the right. */
	let {
		title,
		id,
		link,
		children
	}: {
		title: string;
		id?: string;
		link?: { href: ResolvedPathname; label: string };
		children?: Snippet;
	} = $props();
</script>

<div class="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2">
	<h2 {id} class="eyebrow">{title}</h2>
	<span aria-hidden="true" class="h-px min-w-8 flex-1 bg-border"></span>
	{@render children?.()}
	{#if link}
		<a href={link.href} class="text-sm font-semibold text-primary hover:underline">
			{link.label} →
		</a>
	{/if}
</div>
