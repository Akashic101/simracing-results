<script lang="ts">
	import type { ChartLap } from '#lib/chart.ts';
	import { lapTime } from '#lib/format.ts';

	let {
		laps,
		selected,
		onselect
	}: { laps: ChartLap[]; selected: string | null; onselect: (key: string) => void } = $props();

	let width = $state(0);
	const height = 300;
	const m = { top: 12, right: 16, bottom: 30, left: 64 };

	const series = $derived(
		Map.groupBy(
			laps.filter((l) => l.ms > 0).toSorted((a, b) => a.lap - b.lap),
			(l) => l.key
		)
	);

	// y range: from the fastest lap to 10% slower, so in/out laps and spins don't flatten the chart.
	const domain = $derived.by(() => {
		const times = laps.filter((l) => l.ms > 0).map((l) => l.ms);
		const clean = laps.filter((l) => l.ms > 0 && l.cuts === 0).map((l) => l.ms);
		const best = Math.min(...(clean.length ? clean : times));
		const worst = Math.max(...times);
		const yMin = best * 0.995;
		const yMax = Math.min(worst, best * 1.1);
		const xMax = Math.max(2, ...laps.map((l) => l.lap));
		return { yMin, yMax: Math.max(yMax, best * 1.01), xMax };
	});

	const plotW = $derived(Math.max(100, width - m.left - m.right));
	const plotH = height - m.top - m.bottom;
	const x = (lap: number) => m.left + ((lap - 1) / (domain.xMax - 1)) * plotW;
	const y = (ms: number) => m.top + (1 - (ms - domain.yMin) / (domain.yMax - domain.yMin)) * plotH;

	function path(points: ChartLap[]) {
		return points
			.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.lap).toFixed(1)},${y(p.ms).toFixed(1)}`)
			.join('');
	}

	const yTicks = $derived.by(() => {
		const span = domain.yMax - domain.yMin;
		const steps = [100, 200, 250, 500, 1000, 2000, 5000, 10000, 30000, 60000];
		const step = steps.find((s) => span / s <= 6) ?? 60000;
		const ticks: number[] = [];
		for (let v = Math.ceil(domain.yMin / step) * step; v <= domain.yMax; v += step) ticks.push(v);
		return ticks;
	});

	const xTicks = $derived.by(() => {
		const step = Math.max(1, Math.ceil(domain.xMax / Math.max(2, Math.floor(plotW / 60))));
		const ticks: number[] = [];
		for (let v = 1; v <= domain.xMax; v += step) ticks.push(v);
		return ticks;
	});

	const selectedLaps = $derived(selected ? (series.get(selected) ?? []) : []);
	const selectedName = $derived(selectedLaps[0]?.name ?? '');

	let hoverLap = $state<number | null>(null);
	const hover = $derived.by(() => {
		if (hoverLap === null) return null;
		const atLap = laps.filter((l) => l.lap === hoverLap && l.ms > 0);
		const fastest = atLap.reduce<ChartLap | null>((b, l) => (!b || l.ms < b.ms ? l : b), null);
		const mine = selectedLaps.find((l) => l.lap === hoverLap) ?? null;
		return { lap: hoverLap, fastest, mine };
	});

	function onmove(e: PointerEvent) {
		const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
		const px = e.clientX - rect.left;
		const lap = Math.round(((px - m.left) / plotW) * (domain.xMax - 1) + 1);
		hoverLap = lap >= 1 && lap <= domain.xMax ? lap : null;
	}

	const clipId = `clip-${Math.random().toString(36).slice(2)}`;
</script>

<div class="relative" bind:clientWidth={width}>
	<div class="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
		{#if selectedName}
			<span class="flex items-center gap-1.5 text-foreground">
				<span class="inline-block h-0.5 w-4 rounded bg-brand"></span>{selectedName}
			</span>
		{/if}
		<span class="flex items-center gap-1.5">
			<span class="inline-block h-px w-4 bg-muted-foreground"></span>Other drivers (click to select)
		</span>
		<span class="flex items-center gap-1.5">
			<span class="inline-block size-2 rounded-full border-2 border-brand"></span>Lap with cuts
		</span>
		<span class="ml-auto">x: lap number · laps more than 10% off the best are cut off</span>
	</div>

	{#if width > 0}
		<svg
			{width}
			{height}
			role="img"
			aria-label="Lap times per lap. {selectedName
				? `${selectedName} highlighted.`
				: ''} The laps table below lists the same data."
			onpointermove={onmove}
			onpointerleave={() => (hoverLap = null)}
			class="block touch-none select-none"
		>
			<defs>
				<clipPath id={clipId}>
					<rect x={m.left} y={m.top - 4} width={plotW} height={plotH + 8} />
				</clipPath>
			</defs>

			{#each yTicks as t (t)}
				<line x1={m.left} x2={m.left + plotW} y1={y(t)} y2={y(t)} class="stroke-border" />
				<text
					x={m.left - 8}
					y={y(t)}
					dy="0.32em"
					text-anchor="end"
					class="fill-muted-foreground text-[11px] num"
				>
					{lapTime(t)}
				</text>
			{/each}
			{#each xTicks as t (t)}
				<text
					x={x(t)}
					y={height - 10}
					text-anchor="middle"
					class="fill-muted-foreground text-[11px] num"
				>
					{t}
				</text>
			{/each}

			<g clip-path="url(#{clipId})">
				{#each [...series] as [key, points] (key)}
					{#if key !== selected}
						<path
							d={path(points)}
							fill="none"
							class="stroke-muted-foreground/35"
							stroke-width="1"
						/>
						<path
							d={path(points)}
							fill="none"
							stroke="transparent"
							stroke-width="10"
							class="cursor-pointer"
							role="button"
							tabindex="-1"
							aria-label="Select {points[0]?.name}"
							onclick={() => onselect(key)}
							onkeydown={(e) => e.key === 'Enter' && onselect(key)}
						/>
					{/if}
				{/each}
				{#if selectedLaps.length}
					<path d={path(selectedLaps)} fill="none" class="stroke-card" stroke-width="5" />
					<path
						d={path(selectedLaps)}
						fill="none"
						class="stroke-brand"
						stroke-width="2"
						stroke-linejoin="round"
					/>
					{#each selectedLaps.filter((l) => l.cuts > 0) as l (l.lap)}
						<circle
							cx={x(l.lap)}
							cy={y(l.ms)}
							r="4"
							class="fill-card stroke-brand"
							stroke-width="2"
						/>
					{/each}
				{/if}
			</g>

			{#if hover}
				<line
					x1={x(hover.lap)}
					x2={x(hover.lap)}
					y1={m.top}
					y2={m.top + plotH}
					class="stroke-muted-foreground"
					stroke-dasharray="2 3"
				/>
				{#if hover.mine}
					<circle
						cx={x(hover.lap)}
						cy={Math.max(m.top, y(hover.mine.ms))}
						r="5"
						class="fill-brand stroke-card"
						stroke-width="2"
					/>
				{/if}
			{/if}
		</svg>
	{:else}
		<div style:height="{height}px"></div>
	{/if}

	{#if hover}
		<div
			class="pointer-events-none absolute top-8 z-10 min-w-44 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg"
			style:left="{Math.min(x(hover.lap) + 12, width - 190)}px"
		>
			<div class="mb-1 font-medium text-foreground">Lap {hover.lap}</div>
			{#if hover.mine}
				<div class="flex justify-between gap-4">
					<span class="text-muted-foreground">{hover.mine.name}</span>
					<span class="text-foreground num">
						{lapTime(hover.mine.ms)}{hover.mine.cuts ? ' (cut)' : ''}
					</span>
				</div>
			{/if}
			{#if hover.fastest}
				<div class="flex justify-between gap-4">
					<span class="text-muted-foreground">Fastest: {hover.fastest.name}</span>
					<span class="text-foreground num">{lapTime(hover.fastest.ms)}</span>
				</div>
			{/if}
		</div>
	{/if}
</div>
