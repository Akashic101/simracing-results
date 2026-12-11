<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * A date and time in the visitor's own time zone. The server doesn't know that zone, so the
	 * first render shows UTC and the browser swaps in local time.
	 */
	let {
		iso,
		weekday = true,
		date = true
	}: { iso: string; weekday?: boolean; date?: boolean } = $props();

	let local = $state(false);
	onMount(() => (local = true));

	const text = $derived.by(() => {
		const d = new Date(iso);
		const opts: Intl.DateTimeFormatOptions = {
			...(weekday ? { weekday: 'short' } : {}),
			...(date ? { day: '2-digit', month: 'short' } : {}),
			hour: '2-digit',
			minute: '2-digit',
			...(local ? {} : { timeZone: 'UTC' })
		};
		const s = new Intl.DateTimeFormat('en-GB', opts).format(d);
		return local ? s : `${s} UTC`;
	});
</script>

<time datetime={iso}>{text}</time>
