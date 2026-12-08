<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import BoxIcon from '@lucide/svelte/icons/box';
	import type { BoxMesh } from '#lib/geometry/box.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import InfoIcon from '@lucide/svelte/icons/info';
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

	let sceneFailed = $state(false);
	const loadScene = () => {
		sceneFailed = false;
		import('./PreviewScene.svelte')
			.then((mod) => (Scene = mod.default))
			.catch(() => (sceneFailed = true));
	};
	onMount(loadScene);

	// Debounced rebuild of the box the readout shows (fallback = last valid box), so the scene
	// never lags the readout; while the form is invalid it stays on that box, dimmed.
	let run = 0;
	$effect(() => {
		const next = fallback;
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

<div class="flex flex-col gap-4 app:h-full">
	<div
		class="relative h-[260px] overflow-hidden border bg-floor sm:h-[40vh] sm:min-h-64 app:h-auto app:min-h-0 app:flex-1"
		data-testid="preview"
		data-ready={built && Scene ? 'true' : 'false'}
		data-slots={built?.box.slots.length}
		role="group"
		aria-label={m.preview_label()}
	>
		{#if Scene && built}
			<Scene mesh={built.mesh} box={built.box} stale={!box} {highlight} />
		{:else}
			<div class="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
				{#if sceneFailed}
					<p class="text-sm" role="alert">{m.preview_error()}</p>
					<Button type="button" variant="outline" onclick={loadScene}>{m.preview_retry()}</Button>
				{:else}
					<BoxIcon class="size-10 motion-safe:animate-pulse" />
					<p class="font-heading text-xl font-semibold tracking-wide">{m.preview_loading()}</p>
				{/if}
			</div>
		{/if}
		{#if error}
			<p class="absolute inset-x-0 bottom-0 bg-destructive p-2 text-sm text-white" role="alert">
				{m.preview_error()}
			</p>
		{/if}
	</div>
	<!-- From 1280 px readout and actions sit side by side instead of stacking under the preview. -->
	<div class="flex flex-col gap-4 app:min-[1280px]:flex-row app:min-[1280px]:items-stretch">
		<div class="flex min-w-0 flex-1 flex-col">
			<Readout box={fallback} volume={built?.mesh.volume} stale={!box} />
			<!-- No window, no supports; follows the shown box (the last valid one while the form is invalid). -->
			{#if fallback.advanced.window && fallback.advanced.windowHeight > 0 && fallback.advanced.windowWidth > 0}
				<p class="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
					<InfoIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{m.supports_note()}
				</p>
			{/if}
		</div>
		<div class="flex min-w-0 flex-col app:min-[1280px]:w-[clamp(20rem,40%,32rem)]">
			<Actions {box} {fallback} />
		</div>
	</div>
</div>
