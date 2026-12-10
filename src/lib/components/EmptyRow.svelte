<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';

	let { colspan, text }: { colspan: number; text: string } = $props();
</script>

<Table.Row class="hover:bg-transparent">
	<Table.Cell {colspan} class="py-12 text-center text-muted-foreground">{text}</Table.Cell>
</Table.Row>
