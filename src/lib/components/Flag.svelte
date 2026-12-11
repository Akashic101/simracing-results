<script lang="ts" module>
	// Every flag as its own file; a page downloads only the flags it shows.
	const files = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {
		query: '?url&no-inline',
		import: 'default',
		eager: true
	});
	const urls = new Map(
		Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url])
	);
</script>

<script lang="ts">
	import { nation } from '#lib/nations.ts';

	/** code: the driver's nation code (DEU, ENG …). Nothing is shown for codes that aren't a country. */
	let { code, class: className = '' }: { code: string | null | undefined; class?: string } =
		$props();

	const n = $derived(nation(code));
	const src = $derived(n ? urls.get(n.flag) : undefined);
</script>

{#if n && src}
	<img
		{src}
		alt={n.name}
		title={n.name}
		width="24"
		height="18"
		class={['inline-block h-[0.9em] w-auto rounded-[2px] align-[-0.05em]', className]}
	/>
{/if}
