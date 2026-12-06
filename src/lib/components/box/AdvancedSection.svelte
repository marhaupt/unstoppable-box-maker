<script lang="ts">
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import type { FormPathLeaves, SuperForm } from 'sveltekit-superforms';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { changedKeys } from '#lib/box/changed.js';
	import { DEFAULT_ADVANCED } from '#lib/box/defaults.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import Field from './Field.svelte';

	let { sf, open = $bindable(false) }: { sf: SuperForm<Box>; open: boolean } = $props();
	// svelte-ignore state_referenced_locally
	const { form } = sf;

	const changed = $derived(changedKeys($form.advanced).length);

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
		class="group flex w-full items-center justify-between border-y py-3 text-left font-heading text-[1.75rem] leading-8 font-semibold tracking-wide uppercase"
	>
		<span class="flex items-center gap-2">
			{m.advanced_heading()}
			{#if changed > 0}
				<Badge class="font-sans tracking-normal normal-case">
					{m.advanced_changed({ count: changed })}
				</Badge>
			{/if}
		</span>
		<ChevronDownIcon class="size-5 transition-transform group-data-[state=open]:rotate-180" />
	</Collapsible.Trigger>
	<Collapsible.Content class="space-y-6 pt-4">
		<Alert.Root variant="warning" role="note">
			<TriangleAlertIcon />
			<Alert.Description>{m.advanced_disclaimer()}</Alert.Description>
		</Alert.Root>
		{#each groups as g (g.help)}
			<fieldset class="space-y-3">
				<p class="text-sm text-muted-foreground">{g.help()}</p>
				<div class="grid grid-cols-2 items-start gap-3">
					{#each g.fields as [key, label] (key)}
						<Field
							form={sf}
							name={`advanced.${key}` as FormPathLeaves<Box>}
							label={label()}
							number
							unit
							decimals={2}
							defaultValue={DEFAULT_ADVANCED[key as keyof typeof DEFAULT_ADVANCED]}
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
