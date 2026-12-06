<script lang="ts">
	import { boxSize, formatMm } from '#lib/box/format.js';
	import type { Box } from '#lib/box/types.js';

	let { box, testid, class: className }: { box: Box; testid: string; class?: string } = $props();
	const text = $derived(boxSize(box).map(formatMm).join(' × '));
</script>

<!-- Re-created on change so the digits roll in; reduced motion skips it. -->
<span class="font-heading font-bold tracking-wide tabular-nums {className}" data-testid={testid}>
	{#key text}<span class="inline-block motion-safe:animate-[roll_220ms_ease-out]">
			{text}
		</span>{/key}
</span>
