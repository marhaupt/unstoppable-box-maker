<script lang="ts">
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { WIDTH_WARNING_MM } from '#lib/box/schema.js';
	import { boxSize, formatInches, formatMm } from '#lib/box/format.js';
	import { filamentEstimate } from '#lib/box/filament.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';

	let { box, volume, stale = false }: { box: Box; volume?: number; stale?: boolean } = $props();
	const filament = $derived(volume === undefined ? null : filamentEstimate(volume));
	const size = $derived(boxSize(box));
	const skeleton =
		'inline-block h-[1em] rounded-sm bg-white/15 align-middle motion-safe:animate-pulse';
	const text = $derived(size.map(formatMm).join(' × '));
</script>

<div class="scoreboard border-2 border-primary/60 px-4 py-3 {stale ? 'opacity-50' : ''}">
	<p class="text-xs font-semibold tracking-widest uppercase opacity-80">{m.size_label()}</p>
	<p
		class="font-heading text-3xl font-semibold tracking-wide tabular-nums sm:text-5xl"
		data-testid="size-mm"
	>
		<!-- Re-created on change so the digits tick in; reduced motion skips it. -->
		{#key text}<span class="inline-block motion-safe:animate-[tick_250ms_ease-out]">
				{text}
			</span>{/key}
		<span class="text-xl opacity-75">{m.unit_mm()}</span>
	</p>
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
