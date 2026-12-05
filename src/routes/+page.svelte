<script lang="ts">
	import { onMount } from 'svelte';
	import { toggleMode } from 'mode-watcher';
	import { toast } from 'svelte-sonner';
	import * as v from 'valibot';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import PackageIcon from '@lucide/svelte/icons/package-open';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { superForm } from 'sveltekit-superforms';
	import { valibotClient } from 'sveltekit-superforms/adapters';
	import BoxForm from '#lib/components/box/BoxForm.svelte';
	import PreviewPanel from '#lib/components/box/PreviewPanel.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { DEFAULT_ADVANCED } from '#lib/box/defaults.js';
	import { writeHash } from '#lib/box/hash.js';
	import { BoxSchema } from '#lib/box/schema.js';
	import { decodeBox } from '#lib/box/url.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import { GAMES, presetToBox } from '#lib/presets/presets.js';

	const game = GAMES.find((g) => g.id === 'dcc-unstoppable')!;
	const defaultBox: Box = presetToBox(
		game,
		game.presets.find((p) => p.id === 'floor-1')!
	);

	const sf = superForm<Box>(defaultBox, {
		SPA: true,
		dataType: 'json',
		validators: valibotClient(BoxSchema),
		validationMethod: 'oninput',
		resetForm: false,
		taintedMessage: false
	});
	const { form } = sf;

	// The schema output (rounded, trimmed) is the box that gets previewed, shared and printed.
	const parsed = $derived(v.safeParse(BoxSchema, $form));
	const box = $derived(parsed.success ? parsed.output : null);
	let lastBox = $state.raw<Box>(defaultBox);
	$effect(() => {
		if (box) lastBox = box;
	});

	// The URL hash is the shared state: read it on load and when it changes, write it back
	// (debounced, no history entries) once the first read is done.
	let hashRead = $state(false);
	const readHash = async () => {
		if (location.hash.length <= 1) return;
		const result = await decodeBox(location.hash);
		if (!result.ok) return void toast(m.link_unreadable());
		form.set(result.box, { taint: false });
		const a = result.box.advanced;
		if (
			Object.keys(a).some((k) => a[k as keyof typeof a] !== DEFAULT_ADVANCED[k as keyof typeof a])
		)
			advancedOpen = true;
	};
	onMount(() => {
		void readHash().finally(() => (hashRead = true));
		const onHashChange = () => void readHash();
		window.addEventListener('hashchange', onHashChange);
		return () => window.removeEventListener('hashchange', onHashChange);
	});
	$effect(() => {
		const b = box;
		if (!hashRead || !b) return;
		const t = setTimeout(() => void writeHash(b), 300);
		return () => clearTimeout(t);
	});

	let highlight = $state<number | null>(null);
	let advancedOpen = $state(false);
</script>

<svelte:head>
	<title>{m.app_title()}</title>
	<meta name="description" content={m.app_description()} />
	<meta property="og:title" content={m.app_title()} />
	<meta property="og:description" content={m.app_description()} />
	<meta property="og:type" content="website" />
</svelte:head>

<div class="flex min-h-screen flex-col">
	<header class="border-t-4 border-b border-primary bg-card">
		<div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
			<h1 class="flex items-center gap-2.5 text-2xl font-bold tracking-wider sm:text-4xl">
				<PackageIcon
					class="size-8 bg-primary p-1 text-primary-foreground sm:size-9"
					aria-hidden="true"
				/>
				{m.app_title()}
			</h1>
			<Button onclick={toggleMode} variant="outline" size="icon" aria-label={m.theme_toggle()}>
				<SunIcon class="dark:hidden" />
				<MoonIcon class="hidden dark:block" />
			</Button>
		</div>
	</header>
	<main
		class="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 pt-4 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-12 lg:pt-8 lg:pb-8"
	>
		<aside class="lg:sticky lg:top-6 lg:order-last lg:self-start">
			<PreviewPanel {box} fallback={lastBox} {highlight} />
		</aside>
		<BoxForm {sf} bind:highlight bind:advancedOpen />
	</main>
	<footer class="border-t">
		<p class="mx-auto w-full max-w-6xl px-4 py-4 text-sm text-muted-foreground sm:px-6">
			{m.footer_disclaimer()}
		</p>
	</footer>
</div>
