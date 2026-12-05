<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import type { FormPathLeaves, SuperForm } from 'sveltekit-superforms';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { DEFAULT_ADVANCED } from '#lib/box/defaults.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import Field from './Field.svelte';

	let { sf, open = $bindable(false) }: { sf: SuperForm<Box>; open: boolean } = $props();
	// svelte-ignore state_referenced_locally
	const { form } = sf;

	const groups: { help: () => string; fields: [string, () => string][] }[] = [
		{
			help: m.advanced_walls_help,
			fields: [
				['wall', m.adv_wall],
				['floor', m.adv_floor]
			]
		},
		{
			help: m.advanced_size_help,
			fields: [
				['length', m.adv_length],
				['height', m.adv_height]
			]
		},
		{
			help: m.advanced_cutout_help,
			fields: [
				['cutoutDepth', m.adv_cutoutDepth],
				['cutoutWidth', m.adv_cutoutWidth],
				['cutoutChamfer', m.adv_cutoutChamfer],
				['topChamfer', m.adv_topChamfer]
			]
		},
		{
			help: m.advanced_window_help,
			fields: [
				['windowHeight', m.adv_windowHeight],
				['windowWidth', m.adv_windowWidth],
				['windowChamfer', m.adv_windowChamfer]
			]
		}
	];
</script>

<Collapsible.Root bind:open>
	<Collapsible.Trigger
		class="group flex w-full items-center justify-between border-y py-2 text-left font-heading text-xl font-semibold tracking-wide uppercase"
	>
		{m.advanced_heading()}
		<ChevronDownIcon class="size-5 transition-transform group-data-[state=open]:rotate-180" />
	</Collapsible.Trigger>
	<Collapsible.Content class="space-y-6 pt-4">
		{#each groups as g (g.help)}
			<fieldset class="space-y-3">
				<p class="text-sm text-muted-foreground">{g.help()}</p>
				<div class="grid grid-cols-2 gap-3">
					{#each g.fields as [key, label] (key)}
						<Field
							form={sf}
							name={`advanced.${key}` as FormPathLeaves<Box>}
							label={label()}
							number
							unit
							decimals={2}
						/>
					{/each}
				</div>
			</fieldset>
		{/each}
		<Button
			type="button"
			variant="outline"
			onclick={() => ($form.advanced = { ...DEFAULT_ADVANCED })}
		>
			{m.advanced_reset()}
		</Button>
	</Collapsible.Content>
</Collapsible.Root>
