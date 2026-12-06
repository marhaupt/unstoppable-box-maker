<script lang="ts">
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { WIDTH_WARNING_MM } from '#lib/box/schema.js';
	import { boxSize, formatInches } from '#lib/box/format.js';
	import SizeDigits from './SizeDigits.svelte';
	import { filamentEstimate } from '#lib/box/filament.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';

	let { box, volume, stale = false }: { box: Box; volume?: number; stale?: boolean } = $props();
	const filament = $derived(volume === undefined ? null : filamentEstimate(volume));
	const size = $derived(boxSize(box));
	const skeleton =
		'inline-block h-[1em] rounded-sm bg-white/15 align-middle motion-safe:animate-pulse';
</script>

<div
	class="scoreboard chamfer-edge flex h-full flex-col px-4 py-3 app:min-[1920px]:flex-row app:min-[1920px]:flex-wrap app:min-[1920px]:items-baseline app:min-[1920px]:gap-x-10"
	data-stale={stale}
>
	<!-- Below the app layout the header band is hidden, so the size is shown here. -->
	<div class="app:hidden">
		<p class="size-caption text-xs font-semibold tracking-[0.08em] uppercase opacity-80">
			{stale ? m.size_stale() : m.size_label()}
		</p>
		<p class="text-4xl leading-none">
			<SizeDigits {box} testid="size-mm-stack" />
			<span class="font-heading text-xl font-semibold opacity-75">{m.unit_mm()}</span>
		</p>
	</div>
	<p class="scoreboard-dim text-sm tabular-nums" title={m.size_inches_note()} data-testid="size-in">
		{m.size_inches({
			w: formatInches(size[0]),
			l: formatInches(size[1]),
			h: formatInches(size[2])
		})}
	</p>
	<!-- Both lines are always there so the readout keeps its height while the first mesh builds. -->
	<p class="scoreboard-dim text-sm tabular-nums" data-testid="filament">
		{#if filament}
			{m.filament_estimate({ g: Math.round(filament.grams), m: filament.meters.toFixed(1) })}
		{:else}
			<span class={skeleton + ' w-56'} aria-hidden="true"></span>
		{/if}
	</p>
	<p class="scoreboard-dim text-xs">
		{#if filament}
			{m.filament_note()}
		{:else}
			<span class={skeleton + ' w-72 max-w-full'} aria-hidden="true"></span>
		{/if}
	</p>
</div>
{#if size[0] > WIDTH_WARNING_MM}
	<p class="mt-2 flex items-start gap-2 text-sm text-warning" role="status">
		<TriangleAlertIcon class="mt-0.5 size-4 shrink-0" />
		{m.width_warning({ max: WIDTH_WARNING_MM })}
	</p>
{/if}
