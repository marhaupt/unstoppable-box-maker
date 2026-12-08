<script lang="ts">
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import type { FormPathLeaves, SuperForm } from 'sveltekit-superforms';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import * as v from 'valibot';
	import { ADVANCED_LIMITS, AdvancedSchema } from '#lib/box/schema.js';
	import { changedKeys } from '#lib/box/changed.js';
	import { CUTOUT_KEYS, advancedDefaults, autoCutouts, resolveAdvanced } from '#lib/box/cutouts.js';
	import type { AdvancedNumberKey, Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import { baselineFor } from '#lib/presets/presets.js';
	import Field from './Field.svelte';

	let { sf, open = $bindable(false) }: { sf: SuperForm<Box>; open: boolean } = $props();
	// svelte-ignore state_referenced_locally
	const { form } = sf;

	const isAuto = (key: string) => auto && (CUTOUT_KEYS as readonly string[]).includes(key);
	const WINDOW_KEYS = ['windowHeight', 'windowWidth', 'windowChamfer'] as const;
	// The window fields are hidden (and unchecked) while off, so an invalid one would block Download
	// unseen: on switching off, out-of-range or half-typed values go back to the default, and when the
	// rest still fails a window check (e.g. chamfer vs height) the whole group does.
	const setWindow = (on: boolean) => {
		const a = $form.advanced;
		if (!on) {
			const bad = (k: (typeof WINDOW_KEYS)[number]) => {
				const x: unknown = a[k];
				const [lo, hi] = ADVANCED_LIMITS[k];
				return typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi;
			};
			for (const k of WINDOW_KEYS) if (bad(k)) a[k] = defaults[k];
			const r = v.safeParse(AdvancedSchema, { ...a, window: true });
			if (r.issues?.some((i) => v.getDotPath(i)?.startsWith('window')))
				for (const k of WINDOW_KEYS) a[k] = defaults[k];
		}
		a.window = on;
		$form.advanced = a;
	};

	const setAuto = (on: boolean) => {
		const a = $form.advanced;
		a.autoCutouts = on;
		$form.advanced = a;
	};

	// The loaded preset's values (else the global defaults) are what "changed" compares with.
	const base = $derived(baselineFor($form.preset));
	const changed = $derived(changedKeys($form.advanced, base).length);
	const defaults = $derived(advancedDefaults($form.advanced, base));
	const auto = $derived($form.advanced.autoCutouts);
	const tooSmall = $derived(auto && autoCutouts($form.advanced) === null);
	// In auto mode the fields hold the computed values (the schema output already does).
	$effect(() => {
		if (!auto) return;
		const a = $form.advanced;
		if (CUTOUT_KEYS.some((k) => a[k] !== defaults[k]))
			$form.advanced = { ...a, ...Object.fromEntries(CUTOUT_KEYS.map((k) => [k, defaults[k]])) };
	});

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
			{@const isWindow = g.help === m.advanced_window_help}
			<fieldset class="space-y-3">
				<p class="text-sm text-muted-foreground">{g.help()}</p>
				{#if isWindow}
					<div class="space-y-1.5">
						<div class="flex items-center gap-3">
							<Switch
								id="advanced-window"
								checked={$form.advanced.window}
								onCheckedChange={setWindow}
								aria-describedby="advanced-window-help"
							/>
							<Label for="advanced-window" class="text-base">{m.adv_window()}</Label>
							{#if !$form.advanced.window}
								<Button
									type="button"
									variant="ghost"
									size="icon-xs"
									class="relative after:absolute after:-inset-2"
									aria-label={m.field_reset({ label: m.adv_window() })}
									onclick={() => setWindow(true)}
								>
									<RotateCcwIcon />
								</Button>
							{/if}
						</div>
						<p id="advanced-window-help" class="text-sm text-muted-foreground">
							{m.advanced_window_switch_help()}
						</p>
					</div>
				{/if}
				<div class="grid grid-cols-2 items-start gap-3" hidden={isWindow && !$form.advanced.window}>
					{#each g.fields as [key, label] (key)}
						<Field
							form={sf}
							name={`advanced.${key}` as FormPathLeaves<Box>}
							label={label()}
							number
							unit
							decimals={2}
							defaultValue={isAuto(key) ? undefined : defaults[key as AdvancedNumberKey]}
							readonly={isAuto(key)}
						/>
					{/each}
				</div>
				{#if g.help === m.advanced_size_help}
					<div class="space-y-1.5">
						<div class="flex items-center gap-3">
							<Switch
								id="advanced-auto"
								checked={auto}
								onCheckedChange={setAuto}
								aria-describedby="advanced-auto-help"
							/>
							<Label for="advanced-auto" class="text-base">{m.adv_autoCutouts()}</Label>
						</div>
						<p id="advanced-auto-help" class="text-sm text-muted-foreground">
							{m.advanced_auto_help()}
						</p>
						{#if tooSmall}
							<p class="text-sm text-destructive" role="status">{m.advanced_auto_too_small()}</p>
						{/if}
					</div>
				{/if}
			</fieldset>
		{/each}
		<Button
			type="button"
			variant="outline"
			onclick={() => ($form.advanced = resolveAdvanced(base))}
		>
			{m.advanced_reset()}
		</Button>
	</Collapsible.Content>
</Collapsible.Root>
