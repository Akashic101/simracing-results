<script lang="ts">
	import AchievementForm from '#lib/components/AchievementForm.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { adminAchievementsHref } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>New achievement · Admin · Syndicate Motorsport</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader
	title="New achievement"
	back={{ href: adminAchievementsHref(), label: 'Achievements' }}
/>

<AchievementForm
	isNew
	values={form?.values ?? { category: 'special', level: 1, sort_order: data.nextSortOrder }}
	errors={form?.errors}
	submitLabel="Create achievement"
/>
