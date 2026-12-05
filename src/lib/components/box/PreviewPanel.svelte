<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import BoxIcon from '@lucide/svelte/icons/box';
	import type { BoxMesh } from '#lib/geometry/box.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import Actions from './Actions.svelte';
	import Readout from './Readout.svelte';

	let {
		box,
		fallback,
		highlight = null
	}: { box: Box | null; fallback: Box; highlight?: number | null } = $props();

	type SceneProps = { mesh: BoxMesh; box: Box; stale?: boolean; highlight?: number | null };
	let Scene = $state.raw<Component<SceneProps>>();
	let built = $state.raw<{ mesh: BoxMesh; box: Box }>();
	let error = $state(false);

	onMount(async () => {
		Scene = (await import('./PreviewScene.svelte')).default;
	});

	// Debounced rebuild; an invalid form keeps the last valid mesh (shown dimmed).
	let run = 0;
	$effect(() => {
		const next = box;
		if (!next) return;
		const id = ++run;
		const build = async () => {
			try {
				const { buildBoxMesh } = await import('#lib/geometry/box.js');
				const mesh = await buildBoxMesh(next);
				if (id !== run) return;
				built = { mesh, box: next };
				error = false;
			} catch {
				if (id === run) error = true;
			}
		};
		const t = setTimeout(() => void build(), 120);
		return () => clearTimeout(t);
	});
</script>

<div class="flex h-full flex-col gap-4">
	<div
		class="relative h-[40vh] min-h-64 overflow-hidden border bg-card lg:h-auto lg:min-h-0 lg:flex-1"
		data-testid="preview"
		data-ready={built && Scene ? 'true' : 'false'}
		data-slots={built?.box.slots.length}
		role="img"
		aria-label={m.preview_label()}
	>
		{#if Scene && built}
			<Scene mesh={built.mesh} box={built.box} stale={!box} {highlight} />
		{:else}
			<div class="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
				<BoxIcon class="size-10 motion-safe:animate-pulse" />
				<p class="font-heading text-lg tracking-widest uppercase">{m.preview_loading()}</p>
			</div>
		{/if}
		{#if error}
			<p class="absolute inset-x-0 bottom-0 bg-destructive p-2 text-sm text-white" role="alert">
				{m.preview_error()}
			</p>
		{/if}
	</div>
	<Readout box={fallback} stale={!box} />
	<Actions {box} />
</div>
