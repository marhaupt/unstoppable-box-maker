<script lang="ts">
	import { toast } from 'svelte-sonner';
	import * as v from 'valibot';
	import { superForm } from 'sveltekit-superforms';
	import { BoxSchema } from '#lib/box/schema.js';
	import type { Box } from '#lib/box/types.js';
	import { GAMES, presetToBox } from '#lib/presets/presets.js';
	import { m } from '#lib/paraglide/messages.js';
	import AdvancedSection from './AdvancedSection.svelte';
	import Field from './Field.svelte';
	import PresetPicker from './PresetPicker.svelte';
	import SlotList from './SlotList.svelte';

	let {
		sf,
		highlight = $bindable(null),
		advancedOpen = $bindable(false)
	}: {
		sf: ReturnType<typeof superForm<Box>>;
		highlight: number | null;
		advancedOpen: boolean;
	} = $props();
	// svelte-ignore state_referenced_locally
	const { form, enhance, errors } = sf;

	// Superforms only reports errors for the edited field; cross-field checks (e.g. window vs
	// cut-out) land on another field, so validate everything after every change. A valid
	// validateForm({ update }) writes the parsed output back into the form (a loop), so it only
	// runs while invalid; when valid the errors are cleared by hand.
	$effect(() => {
		if (v.safeParse(BoxSchema, $form).success) errors.set({});
		else void sf.validateForm({ update: true });
	});

	const pick = (gameId: string, presetId: string) => {
		const game = GAMES.find((g) => g.id === gameId);
		const preset = game?.presets.find((p) => p.id === presetId);
		if (!game || !preset) return;
		const previous = structuredClone($form);
		form.set(presetToBox(game, preset), { taint: false });
		toast(m.preset_loaded({ name: preset.name }), {
			action: { label: m.undo(), onClick: () => form.set(previous, { taint: false }) }
		});
	};
</script>

<form
	id="form"
	method="POST"
	use:enhance
	class="flex flex-col gap-6 app:min-h-0"
	onsubmit={(e) => e.preventDefault()}
>
	<PresetPicker onpick={pick} />
	<Field form={sf} name="name" label={m.box_name_label()} placeholder={m.box_name_placeholder()} />
	<!-- App layout: only this part scrolls; the padding keeps a focused field clear of the edges. -->
	<div
		data-testid="form-scroll"
		class="app:scroll-shadows relative space-y-6 app:-mx-3 app:min-h-0 app:flex-1 app:scroll-py-8 app:overflow-y-auto app:px-3"
	>
		<section class="space-y-3">
			<h2 class="text-[1.75rem] leading-8">{m.slots_heading()}</h2>
			<p class="text-sm text-muted-foreground">{m.slots_help()}</p>
			<SlotList {sf} bind:highlight />
		</section>
		<AdvancedSection {sf} bind:open={advancedOpen} />
	</div>
</form>
