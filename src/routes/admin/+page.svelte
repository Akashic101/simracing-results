<script lang="ts">
	import TrophyIcon from '@lucide/svelte/icons/trophy';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { adminAchievementsHref } from '#lib/links.ts';
</script>

<svelte:head>
	<title>Admin · Syndicate Motorsport</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader title="Admin" description="For members with the Mod role on our Discord server." />

<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
	<li>
		<a
			href={adminAchievementsHref()}
			class="flex h-full gap-4 rounded-lg border bg-card p-5 hover:border-primary"
		>
			<TrophyIcon class="size-6 shrink-0 text-primary" />
			<span>
				<span class="block font-bold">Achievements</span>
				<span class="text-sm text-muted-foreground">
					Create, edit, hide and delete achievements; award or take them away; approve missing ones.
				</span>
			</span>
		</a>
	</li>
</ul>
