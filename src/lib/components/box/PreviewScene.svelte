<script lang="ts">
	import {
		BufferAttribute,
		BufferGeometry,
		Color,
		EdgesGeometry,
		PerspectiveCamera,
		Vector3
	} from 'three';
	import ResetIcon from '@lucide/svelte/icons/rotate-ccw';
	import TagsIcon from '@lucide/svelte/icons/tags';
	import { Canvas, T } from '@threlte/core';
	import { OrbitControls } from '@threlte/extras';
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

	// Slot labels are a screen-space callout column left of the box: each label sits as close to the
	// projected rim of its opening as the 22 px row height allows, with a leader line to it. Rows never
	// overlap, whatever the slot widths or the camera.
	let labels = $state(true);
	let W = $state(0);
	let H = $state(0);
	// Pixel sizes below are for a 16 px root; u follows the root font size (steps up on 2K and 4K).
	const u = $derived(
		(void W, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16)
	);
	const ROW = $derived(22 * u);
	const NAME_MAX = 18;
	// Left strip kept free of the box (the camera view is shifted right) for the label column.
	const gutter = $derived(Math.min(130 * u, W * 0.35));
	let anchors = $state<{ x: number; y: number }[]>([]);
	// Screen bbox of the whole box in px (all 8 corners); fit() and the e2e tests use it.
	const corners = () =>
		[-1, 1].flatMap((i) =>
			[-1, 1].flatMap((j) =>
				[0, 1].map((k) => new Vector3((i * width) / 2, (j * a.length) / 2, k * a.height))
			)
		);
	const screenBox = () => {
		const pts = corners().map((c) => c.project(camera!));
		const xs = pts.map((v) => ((v.x + 1) / 2) * W);
		const ys = pts.map((v) => ((1 - v.y) / 2) * H);
		return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
	};
	let bbox = $state('');
	const project = () => {
		if (!camera || !W) return;
		camera.updateMatrixWorld();
		const b = screenBox();
		bbox = [b.x0, b.y0, b.x1, b.y1].map(Math.round).join(',');
		let x = a.wall;
		anchors = box.slots.map((s) => {
			const v = new Vector3(x + s.depth / 2 - width / 2, -a.length / 2, a.height).project(camera!);
			x += s.depth + a.wall;
			return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
		});
	};
	const callouts = $derived.by(() => {
		const gap = Math.min(ROW, (H - 8) / (anchors.length || 1));
		const order = anchors.map((p, i) => ({ i, p })).sort((u, v) => u.p.y - v.p.y);
		const ys = order.map(({ p }) => Math.min(Math.max(p.y, gap / 2), H - gap / 2));
		for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + gap);
		for (let k = ys.length - 1; k >= 0; k--)
			ys[k] = Math.min(ys[k], k === ys.length - 1 ? H - gap / 2 : ys[k + 1] - gap);
		const col = Math.max(60 * u, Math.min(...anchors.map((p) => p.x)) - 14 * u);
		return {
			col,
			items: order.map(({ i, p }, k) => {
				const name = box.slots[i]?.name ?? ''; // anchors lag the slots by one effect run
				const short = name.length > NAME_MAX ? `${name.slice(0, NAME_MAX)}…` : name;
				return { i, p, y: ys[k], text: short ? `${i + 1} ${short}` : `${i + 1}` };
			})
		};
	});
	$effect(() => {
		void [W, H, camera, box.slots, a.wall, a.height, a.length, width];
		project();
	});
	$effect(() => {
		const c = controls;
		c?.addEventListener('change', project);
		return () => c?.removeEventListener('change', project);
	});
	$effect(() => {
		if (!camera || !W) return;
		camera.setViewOffset(W, H, -gutter / 2, 0, W, H);
	});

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
	// A small edit keeps the user's view, unless the box no longer fits in it.
	const inView = () => {
		const b = screenBox();
		return b.x0 >= gutter && b.x1 <= W && b.y0 >= 0 && b.y1 <= H;
	};
	const fit = () => {
		if (!camera || !controls || !W) return;
		fitted = size;
		camera.aspect = W / H;
		camera.setViewOffset(W, H, -gutter / 2, 0, W, H);
		controls.target.set(0, 0, a.height / 2);
		const dir = [1, -0.55, 1.15];
		const unit = Math.hypot(...dir);
		// Project the 8 corners and back off until they fit the free area (right of the label
		// gutter) with a margin; perspective is not linear in the distance, so iterate.
		const cx = (W + gutter) / 2;
		let dist = Math.hypot(width, a.length, a.height);
		for (let i = 0; i < 8; i++) {
			const k = dist / unit;
			camera.position.set(dir[0] * k, dir[1] * k, dir[2] * k + a.height / 2);
			camera.lookAt(controls.target);
			camera.updateMatrixWorld();
			const b = screenBox();
			const halfW = Math.max(cx - b.x0, b.x1 - cx);
			const halfH = Math.max(H / 2 - b.y0, b.y1 - H / 2);
			dist *= Math.max(halfW / ((W - gutter) / 2 - W * 0.03), halfH / (H * 0.47));
		}
		camera.position.set(
			(dir[0] * dist) / unit,
			(dir[1] * dist) / unit,
			(dir[2] * dist) / unit + a.height / 2
		);
		controls.update();
		project();
	};
	$effect(() => {
		if (!camera || !controls || !W) return;
		const ratio = size / (fitted || size);
		if (fitted && ratio < 1.3 && ratio > 1 / 1.3 && inView()) return;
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
	</T.Group>
</Canvas>
<div
	class="pointer-events-none absolute inset-0 overflow-hidden"
	data-testid="preview-overlay"
	data-bbox={bbox}
	bind:clientWidth={W}
	bind:clientHeight={H}
>
	{#if labels}
		<svg class="absolute inset-0 size-full" aria-hidden="true">
			{#each callouts.items as l (l.i)}
				<line
					x1={callouts.col}
					y1={l.y}
					x2={l.p.x}
					y2={l.p.y}
					class={l.i === highlight ? 'stroke-primary' : 'stroke-foreground/50'}
				/>
			{/each}
		</svg>
		{#each callouts.items as l (l.i)}
			<span
				class="absolute -translate-y-1/2 truncate border px-1.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap tabular-nums {l.i ===
				highlight
					? 'border-primary bg-primary text-primary-foreground'
					: 'bg-card/90 text-foreground'}"
				style="right: {W - callouts.col}px; top: {l.y}px; max-width: {callouts.col - 4 * u}px"
				data-testid="slot-label"
				data-slot={l.i}
			>
				{l.text}
			</span>
		{/each}
	{/if}
</div>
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
