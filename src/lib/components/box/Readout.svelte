<script lang="ts">
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { WIDTH_WARNING_MM } from '#lib/box/schema.js';
	import { boxSize, formatInches, formatMm } from '#lib/box/format.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';

	let { box, stale = false }: { box: Box; stale?: boolean } = $props();
	const size = $derived(boxSize(box));
</script>

<div class="border-l-4 border-primary pl-4 {stale ? 'opacity-50' : ''}">
	<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
		{m.size_label()}
	</p>
	<p class="font-heading text-4xl font-semibold tracking-wide tabular-nums" data-testid="size-mm">
		{size.map(formatMm).join(' × ')}
		<span class="text-xl text-muted-foreground">{m.unit_mm()}</span>
	</p>
	<p
		class="text-sm text-muted-foreground tabular-nums"
		title={m.size_inches_note()}
		data-testid="size-in"
	>
		{m.size_inches({
			w: formatInches(size[0]),
			l: formatInches(size[1]),
			h: formatInches(size[2])
		})}
	</p>
</div>
{#if size[0] > WIDTH_WARNING_MM}
	<p class="mt-2 flex items-start gap-2 text-sm text-warning" role="status">
		<TriangleAlertIcon class="mt-0.5 size-4 shrink-0" />
		{m.width_warning({ max: WIDTH_WARNING_MM })}
	</p>
{/if}
