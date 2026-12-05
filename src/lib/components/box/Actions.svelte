<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import LinkIcon from '@lucide/svelte/icons/link';
	import { toast } from 'svelte-sonner';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { stlFilename } from '#lib/box/filename.js';
	import { writeHash } from '#lib/box/hash.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';

	let { box }: { box: Box | null } = $props();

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

<!-- Phone: a sticky bar at the bottom of the screen; desktop: inline under the readout. -->
<div
	class="flex gap-2 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:border-t max-lg:bg-card max-lg:p-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))]"
>
	<Tooltip.Root disabled={!!box}>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<!-- A disabled button gets no hover events, so the tooltip hangs on a wrapper. -->
				<span {...props} class="inline-flex max-lg:flex-1">
					<Button type="button" size="lg" class="max-lg:w-full" disabled={!box} onclick={download}>
						<DownloadIcon />{m.download()}
					</Button>
				</span>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{m.download_invalid()}</Tooltip.Content>
	</Tooltip.Root>
	<Tooltip.Root disabled={!!box}>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<span {...props} class="inline-flex">
					<Button type="button" size="lg" variant="outline" disabled={!box} onclick={copyLink}>
						<LinkIcon />{m.copy_link()}
					</Button>
				</span>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{m.download_invalid()}</Tooltip.Content>
	</Tooltip.Root>
</div>
<p class="mt-3 text-sm text-muted-foreground">{m.supports_note()}</p>
