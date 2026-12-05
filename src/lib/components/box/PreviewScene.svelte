<script lang="ts">
	import { BufferAttribute, BufferGeometry, Color, PerspectiveCamera } from 'three';
	import { Canvas, T } from '@threlte/core';
	import { OrbitControls } from '@threlte/extras';
	import type { OrbitControls as OrbitControlsType } from 'three/examples/jsm/controls/OrbitControls.js';
	import { mode } from 'mode-watcher';
	import type { BoxMesh } from '#lib/geometry/box.js';
	import type { Box } from '#lib/box/types.js';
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

	const a = $derived(box.advanced);
	const width = $derived(
		box.slots.reduce((sum, s) => sum + s.depth, 0) + (box.slots.length + 1) * a.wall
	);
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

	// Colours come from the CSS theme tokens and are re-read when the theme switches.
	let colors = $state({
		box: new Color(),
		hi: new Color(),
		grid: new Color(),
		gridMid: new Color()
	});
	$effect(() => {
		void mode.current;
		const t = setTimeout(() => {
			colors = {
				box: cssColor('--preview-box'),
				hi: cssColor('--preview-hi'),
				grid: cssColor('--preview-grid'),
				gridMid: cssColor('--preview-grid-mid')
			};
		});
		return () => clearTimeout(t);
	});

	const reduceMotion =
		typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Fit the camera on first load and when the box size changes a lot; otherwise keep the
	// user's view.
	let camera = $state<PerspectiveCamera>();
	let controls = $state<OrbitControlsType>();
	let fitted = 0;
	$effect(() => {
		if (!camera || !controls) return;
		const ratio = size / (fitted || size);
		if (fitted && ratio < 1.3 && ratio > 1 / 1.3) return;
		fitted = size;
		const dist =
			(Math.hypot(width, a.length, a.height) / 2 / Math.sin((camera.fov * Math.PI) / 360)) * 1.05;
		const dir = [0.75, -1.1, 0.8];
		const k = dist / Math.hypot(...dir);
		camera.position.set(dir[0] * k, dir[1] * k, dir[2] * k + a.height / 2);
		controls.target.set(0, 0, a.height / 2);
		controls.update();
	});
</script>

<Canvas>
	<T.PerspectiveCamera makeDefault bind:ref={camera} fov={32} near={1} far={5000} up={[0, 0, 1]}>
		<OrbitControls bind:ref={controls} enableDamping={!reduceMotion} enablePan={false} />
	</T.PerspectiveCamera>
	<T.AmbientLight intensity={1.1} />
	<T.DirectionalLight position={[120, -200, 260]} intensity={2.2} />
	<T.DirectionalLight position={[-200, 100, 80]} intensity={0.8} />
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
		{#if slotBox}
			<T.Mesh position={[...slotBox.position]}>
				<T.BoxGeometry args={slotBox.args} />
				<T.MeshBasicMaterial color={colors.hi} transparent opacity={0.45} depthWrite={false} />
			</T.Mesh>
		{/if}
	</T.Group>
</Canvas>
