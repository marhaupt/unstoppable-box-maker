<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import LinkIcon from '@lucide/svelte/icons/link';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { stlFilename } from '#lib/box/filename.js';
	import { writeHash } from '#lib/box/hash.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import SizeDigits from './SizeDigits.svelte';

	let { box, fallback }: { box: Box | null; fallback: Box } = $props();
	// No window, no supports: the note follows the shown box (the last valid one while the form is invalid).
	const needsSupports = $derived((box ?? fallback).advanced.window);

	const download = async () => {
		if (!box) return;
		try {
			const [{ buildBoxMesh }, { toBinaryStl }] = await Promise.all([
				import('#lib/geometry/box.js'),
				import('#lib/geometry/stl.js')
			]);
			const blob = new Blob([toBinaryStl(await buildBoxMesh(box)) as BlobPart], {
				type: 'model/stl'
			});
			const a = document.createElement('a');
			a.href = URL.createObjectURL(blob);
			a.download = stlFilename(box);
			document.body.append(a);
			a.click();
			a.remove();
			setTimeout(() => URL.revokeObjectURL(a.href), 1000); // some browsers lose the download otherwise
		} catch {
			toast.error(m.download_failed());
		}
	};

	const copyLink = async () => {
		try {
			if (!box) return;
			await writeHash(box); // the hash write is debounced; make sure the link is current
			await navigator.clipboard.writeText(location.href);
			toast(m.link_copied());
		} catch {
			toast.error(m.link_copy_failed());
		}
	};
</script>

<!-- Phone and short windows: a sticky bar at the bottom of the screen; app layout: inline under the readout. -->
<div
	class="flex gap-2 noapp:fixed noapp:inset-x-0 noapp:bottom-0 noapp:z-20 noapp:border-t noapp:bg-card noapp:p-3 noapp:pb-[max(0.75rem,env(safe-area-inset-bottom))]"
>
	<!-- Console bar: the live size (the header band is not shown here) beside the actions. -->
	<p
		class="scoreboard-band chamfer-edge min-w-0 flex-1 px-3 py-1 [--b:1px] [--c:6px] app:hidden"
		data-stale={!box}
	>
		<span
			class="size-caption block text-[0.625rem] leading-4 font-semibold tracking-[0.04em] uppercase opacity-80"
		>
			{box ? m.size_label() : m.size_stale()}
		</span>
		<SizeDigits
			box={fallback}
			testid="size-mm-bar"
			class="block text-[clamp(1rem,calc(12.3vw-30px),1.5rem)] leading-6 whitespace-nowrap"
		/>
	</p>
	<!-- The wrapper draws the focus ring of the clipped (chamfered) button. -->
	<span class="chamfer-focus inline-flex">
		<Button type="button" size="lg" class="noapp:h-full" disabled={!box} onclick={download}>
			<DownloadIcon class="max-sm:hidden" />{m.download()}
		</Button>
	</span>
	<Button
		type="button"
		size="lg"
		variant="outline"
		class="max-sm:w-11 max-sm:px-0 noapp:h-auto"
		disabled={!box}
		onclick={copyLink}
	>
		<LinkIcon /><span class="max-sm:sr-only">{m.copy_link()}</span>
	</Button>
</div>
<!-- The reason for a disabled button is text, not a hover tooltip; it shares the cell with the supports note. -->
<div class="mt-3 grid text-sm">
	<p
		class="col-start-1 row-start-1 flex items-start gap-2 font-medium text-destructive"
		role="status"
	>
		{#if !box}<TriangleAlertIcon
				class="mt-0.5 size-4 shrink-0"
				aria-hidden="true"
			/>{m.download_invalid()}{/if}
	</p>
	{#if needsSupports}
		<p class="col-start-1 row-start-1 text-muted-foreground" class:invisible={!box}>
			{m.supports_note()}
		</p>
	{/if}
</div>
