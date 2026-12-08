<script lang="ts">
	import { SITE_URL } from '#lib/site.js';
	import { onMount } from 'svelte';
	import { toggleMode } from 'mode-watcher';
	import { toast } from 'svelte-sonner';
	import * as v from 'valibot';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import PackageIcon from '@lucide/svelte/icons/package-open';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { superForm } from 'sveltekit-superforms';
	import { valibotClient } from 'sveltekit-superforms/adapters/valibot';
	import BoxForm from '#lib/components/box/BoxForm.svelte';
	import GuideDialog from '#lib/components/box/GuideDialog.svelte';
	import RelatedDialog from '#lib/components/box/RelatedDialog.svelte';
	import VersionDialog from '#lib/components/box/VersionDialog.svelte';
	import PreviewPanel from '#lib/components/box/PreviewPanel.svelte';
	import SizeDigits from '#lib/components/box/SizeDigits.svelte';
	import { headerSurface } from '#lib/components/box/header-button.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { DEFAULT_ADVANCED } from '#lib/box/defaults.js';
	import { writeHash } from '#lib/box/hash.js';
	import { BoxSchema } from '#lib/box/schema.js';
	import { decodeBox } from '#lib/box/url.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import { GAMES, presetToBox } from '#lib/presets/presets.js';

	const game = GAMES.find((g) => g.id === 'dcc-unstoppable')!;
	// Floor 1 has no overrides, so the default box carries no preset (and no `p` in the URL).
	const defaultBox: Box = {
		...presetToBox(
			game,
			game.presets.find((p) => p.id === 'floor-1')!
		),
		preset: undefined
	};

	const sf = superForm<Box>(defaultBox, {
		SPA: true,
		dataType: 'json',
		validators: valibotClient(BoxSchema),
		validationMethod: 'oninput',
		// Whole-form validation runs on every change; never move focus to the first error.
		autoFocusOnError: false,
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
		if (location.hash.length <= 1) return true;
		const result = await decodeBox(location.hash);
		if (!result.ok) {
			toast(m.link_unreadable());
			return false;
		}
		form.set(result.box, { taint: false });
		const a = result.box.advanced;
		if (
			Object.keys(a).some((k) => a[k as keyof typeof a] !== DEFAULT_ADVANCED[k as keyof typeof a])
		)
			advancedOpen = true;
		return true;
	};
	// After an unreadable link the first write is skipped, so the bad link stays until the user edits.
	let keepBadHash = false;
	onMount(() => {
		void readHash()
			.then((ok) => (keepBadHash = !ok))
			.finally(() => (hashRead = true));
		const onHashChange = () => void readHash();
		window.addEventListener('hashchange', onHashChange);
		return () => window.removeEventListener('hashchange', onHashChange);
	});
	$effect(() => {
		const b = box;
		if (!hashRead || !b) return;
		if (keepBadHash) {
			keepBadHash = false;
			return;
		}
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
	<meta property="og:image" content={`${SITE_URL}/og.png`} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content={`${SITE_URL}/og.png`} />
</svelte:head>

<!-- The hash holds the box, so the skip link moves focus itself instead of changing location.hash. -->
<a
	href="#form"
	onclick={(e) => {
		e.preventDefault();
		document.querySelector<HTMLElement>('#form :is(button, input, select)')?.focus();
	}}
	class="fixed top-2 left-2 z-50 -translate-y-20 bg-primary px-3 py-2 font-medium text-primary-foreground focus:translate-y-0"
>
	{m.skip_to_form()}
</a>
<div class="flex min-h-svh flex-col app:h-dvh app:overflow-hidden noapp:pb-28">
	<header class="masthead border-t-4 border-b border-t-primary border-b-primary/40">
		<div
			class="flex w-full flex-wrap items-center gap-2 px-4 py-2 min-[1920px]:px-10 sm:px-6 app:flex-nowrap app:gap-6 app:py-3"
		>
			<h1
				class="order-1 mr-auto flex min-w-0 items-center gap-2 text-xl leading-none font-bold tracking-wider sm:gap-2.5 sm:text-4xl app:order-none app:mr-0 app:shrink-0 app:text-[clamp(1.5rem,2.4vw,2.5rem)]"
			>
				<PackageIcon
					class="size-8 shrink-0 bg-primary p-1 text-primary-foreground sm:size-9"
					aria-hidden="true"
				/>
				{m.app_title()}
			</h1>
			<!-- App layout: the size is the hero of the header; below it the phone bar shows it. -->
			<div class="hidden min-w-0 flex-1 justify-center app:flex">
				<p
					class="scoreboard-band chamfer-edge flex items-baseline gap-3 px-5 py-2"
					data-stale={!box}
					data-testid="size-band"
				>
					<span class="size-caption text-xs font-semibold tracking-[0.08em] uppercase opacity-80">
						{box ? m.size_label() : m.size_stale()}
					</span>
					<span class="text-[clamp(1.75rem,3.2vw,6rem)] leading-none whitespace-nowrap">
						<SizeDigits box={lastBox} testid="size-mm" />
						<span class="font-heading text-[0.45em] font-semibold opacity-75">{m.unit_mm()}</span>
					</span>
				</p>
			</div>
			<div class="order-3 flex basis-full gap-2 app:order-none app:basis-auto">
				<GuideDialog />
				<RelatedDialog />
			</div>
			<Button
				onclick={toggleMode}
				variant="outline"
				size="icon"
				class="order-2 {headerSurface} app:order-none"
				aria-label={m.theme_toggle()}
			>
				<SunIcon class="dark:hidden" />
				<MoonIcon class="hidden dark:block" />
			</Button>
		</div>
	</header>
	<main
		class="grid w-full flex-1 gap-6 px-4 pt-4 pb-6 min-[1920px]:px-10 sm:px-6 app:min-h-0 app:grid-cols-[clamp(440px,28vw,500px)_minmax(0,1fr)] app:grid-rows-[minmax(0,1fr)] app:gap-8 app:pt-6 app:pb-4"
	>
		<aside class="app:order-last app:min-h-0">
			<PreviewPanel {box} fallback={lastBox} {highlight} />
		</aside>
		<BoxForm {sf} bind:highlight bind:advancedOpen />
	</main>
	<footer class="border-t">
		<div
			class="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-4 text-sm text-muted-foreground min-[1920px]:px-10 sm:px-6 app:py-2"
		>
			<p>{m.footer_disclaimer()}</p>
			<div class="ml-auto flex items-center gap-x-4">
				<a
					href="https://github.com/marhaupt/unstoppable-box-maker"
					target="_blank"
					rel="noopener"
					class="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-foreground noapp:min-h-10"
				>
					{m.footer_source()}<ExternalLinkIcon class="size-3.5" aria-hidden="true" />
				</a>
				<VersionDialog />
			</div>
		</div>
	</footer>
</div>
