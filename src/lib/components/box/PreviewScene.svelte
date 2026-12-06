<script lang="ts">
	import { BufferAttribute, BufferGeometry, Color, EdgesGeometry, PerspectiveCamera } from 'three';
	import ResetIcon from '@lucide/svelte/icons/rotate-ccw';
	import TagsIcon from '@lucide/svelte/icons/tags';
	import { Canvas, T } from '@threlte/core';
	import { HTML, OrbitControls } from '@threlte/extras';
	import type { OrbitControls as OrbitControlsType } from 'three/examples/jsm/controls/OrbitControls.js';
	import { mode } from 'mode-watcher';
	import type { BoxMesh } from '#lib/geometry/box.js';
	import { boxWidth } from '#lib/box/defaults.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cssColor } from './theme.js';

	let {
		mesh,
		box,
		stale = false,
		highlight = null
	}: { mesh: BoxMesh; box: Box; stale?: boolean; highlight?: number | null } = $props();

	const geometry = $derived.by(() => {
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(mesh.positions, 3));
		g.setIndex(new BufferAttribute(mesh.indices, 1));
		return g;
	});
	$effect(() => () => geometry.dispose());
	// Crisp outline: only edges sharper than 25°, so flat faces stay clean.
	const edges = $derived(new EdgesGeometry(geometry, 25));
	$effect(() => () => edges.dispose());

	const a = $derived(box.advanced);
	const width = $derived(boxWidth(box));
	const size = $derived(Math.max(width, a.length, a.height));
	const slotBox = $derived.by(() => {
		const s = highlight === null ? undefined : box.slots[highlight];
		if (!s) return null;
		const x = box.slots.slice(0, highlight!).reduce((sum, p) => sum + p.depth + a.wall, a.wall);
		return {
			position: [x + s.depth / 2, a.length / 2, a.floor + (a.height - a.floor) / 2] as const,
			args: [s.depth, a.length - 2 * a.wall, a.height - a.floor] as [number, number, number]
		};
	});

	// Label per slot above its opening, on the rim of the end that faces the default camera. Narrow slots show only the number, and neighbours
	// alternate in height so labels do not sit on top of each other.
	let labels = $state(true);
	const NAME_MIN_MM = 20;
	const slotLabels = $derived.by(() => {
		let x = a.wall;
		return box.slots.map((s, i) => {
			const label = {
				i,
				x: x + s.depth / 2,
				z: a.height + 4 + (i % 2) * 18,
				text: s.name && s.depth >= NAME_MIN_MM ? `${i + 1} ${truncate(s.name)}` : `${i + 1}`
			};
			x += s.depth + a.wall;
			return label;
		});
	});
	// Thin leader lines from each label down to the rim of its opening.
	const leaders = $derived.by(() => {
		const g = new BufferGeometry();
		g.setAttribute(
			'position',
			new BufferAttribute(
				new Float32Array(slotLabels.flatMap((l) => [l.x, 0, a.height, l.x, 0, l.z])),
				3
			)
		);
		return g;
	});
	$effect(() => () => leaders.dispose());
	const truncate = (n: string) => (n.length > 16 ? `${n.slice(0, 16)}…` : n);

	// Colours come from the CSS theme tokens and are re-read when the theme switches.
	let colors = $state({
		box: new Color(),
		hi: new Color(),
		edge: new Color(),
		grid: new Color(),
		gridMid: new Color()
	});
	$effect(() => {
		void mode.current;
		const t = setTimeout(() => {
			colors = {
				box: cssColor('--preview-box'),
				hi: cssColor('--preview-hi'),
				edge: cssColor('--preview-edge'),
				grid: cssColor('--preview-grid'),
				gridMid: cssColor('--preview-grid-mid')
			};
		});
		return () => clearTimeout(t);
	});

	const reduceMotion =
		typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Fit the camera on first load and when the box size changes a lot; otherwise keep the
	// user's view. The view looks from the +x side (where the cut-out and window show) from
	// above, so the open slots can be seen into.
	let camera = $state<PerspectiveCamera>();
	let controls = $state<OrbitControlsType>();
	let fitted = 0;
	const fit = () => {
		if (!camera || !controls) return;
		fitted = size;
		// A narrow panel (phone) has a small horizontal field of view: back off to keep it in.
		const dist =
			(Math.hypot(width, a.length, a.height) / 2 / Math.sin((camera.fov * Math.PI) / 360)) *
			1.05 *
			Math.max(1, 1 / camera.aspect);
		const dir = [1, -0.55, 1.15];
		const k = dist / Math.hypot(...dir);
		camera.position.set(dir[0] * k, dir[1] * k, dir[2] * k + a.height / 2);
		controls.target.set(0, 0, a.height / 2);
		controls.update();
	};
	$effect(() => {
		if (!camera || !controls) return;
		const ratio = size / (fitted || size);
		if (fitted && ratio < 1.3 && ratio > 1 / 1.3) return;
		fit();
	});
</script>

<Canvas>
	<T.PerspectiveCamera makeDefault bind:ref={camera} fov={32} near={1} far={5000} up={[0, 0, 1]}>
		<OrbitControls bind:ref={controls} enableDamping={!reduceMotion} enablePan={false} />
	</T.PerspectiveCamera>
	<T.HemisphereLight args={[0xffffff, 0x4a4540, 1.3]} position={[0, 0, 1]} />
	<T.DirectionalLight position={[220, -120, 260]} intensity={2.4} />
	<T.DirectionalLight position={[-200, 160, 90]} intensity={0.6} />
	<T.GridHelper
		args={[
			Math.ceil((size * 2.2) / 20) * 20,
			Math.ceil((size * 2.2) / 20) * 2,
			colors.gridMid,
			colors.grid
		]}
		rotation.x={Math.PI / 2}
		position.z={-0.05}
	/>
	<T.Group position={[-width / 2, -a.length / 2, 0]}>
		<T.Mesh {geometry}>
			<T.MeshStandardMaterial
				color={colors.box}
				flatShading
				roughness={0.65}
				metalness={0.05}
				transparent={stale}
				opacity={stale ? 0.35 : 1}
			/>
		</T.Mesh>
		<T.LineSegments geometry={edges}>
			<T.LineBasicMaterial color={colors.edge} transparent={stale} opacity={stale ? 0.35 : 1} />
		</T.LineSegments>
		{#if slotBox}
			<!-- Drawn over the walls (no depth test) so the slot reads even from a low angle. -->
			<T.Mesh position={[...slotBox.position]} renderOrder={1}>
				<T.BoxGeometry args={slotBox.args} />
				<T.MeshBasicMaterial color={colors.hi} transparent opacity={0.4} depthTest={false} />
			</T.Mesh>
		{/if}
		{#if labels}
			<T.LineSegments geometry={leaders}>
				<T.LineBasicMaterial color={colors.edge} />
			</T.LineSegments>
			{#each slotLabels as l (l.i)}
				<T.Group position={[l.x, 0, l.z]}>
					<HTML center pointerEvents="none">
						<span
							class="border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums {l.i ===
							highlight
								? 'border-primary bg-primary text-primary-foreground'
								: 'bg-card/90 text-foreground'}"
							data-testid="slot-label"
							data-slot={l.i}
						>
							{l.text}
						</span>
					</HTML>
				</T.Group>
			{/each}
		{/if}
	</T.Group>
</Canvas>
<button
	type="button"
	class="absolute top-2 right-2 inline-flex size-8 items-center justify-center border bg-card/90 text-foreground hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
	aria-label={m.preview_reset()}
	title={m.preview_reset()}
	onclick={fit}
>
	<ResetIcon class="size-4" aria-hidden="true" />
</button>
<button
	type="button"
	class="absolute top-2 right-12 inline-flex size-8 items-center justify-center border bg-card/90 text-foreground hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-pressed:border-primary aria-pressed:text-primary"
	aria-label={m.preview_labels()}
	title={m.preview_labels()}
	aria-pressed={labels}
	onclick={() => (labels = !labels)}
>
	<TagsIcon class="size-4" aria-hidden="true" />
</button>
