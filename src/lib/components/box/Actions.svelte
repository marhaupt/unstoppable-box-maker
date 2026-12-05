<script lang="ts">
	import LinkIcon from '@lucide/svelte/icons/link';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { writeHash } from '#lib/box/hash.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';

	let { box }: { box: Box | null } = $props();

	const copyLink = async () => {
		try {
			if (box) await writeHash(box); // the hash write is debounced; make sure the link is current
			await navigator.clipboard.writeText(location.href);
			toast(m.link_copied());
		} catch {
			toast.error(m.link_copy_failed());
		}
	};
</script>

<div class="flex flex-wrap gap-2">
	<Button type="button" variant="outline" onclick={copyLink}>
		<LinkIcon />{m.copy_link()}
	</Button>
</div>
