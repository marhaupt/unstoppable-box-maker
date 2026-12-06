<script lang="ts">
	import { tick } from 'svelte';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import XIcon from '@lucide/svelte/icons/x';
	import type { FormPathLeaves, SuperForm } from 'sveltekit-superforms';
	import { Button } from '#lib/components/ui/button/index.js';
	import { MAX_SLOTS } from '#lib/box/schema.js';
	import { addSlot, moveSlot, removeSlot } from '#lib/box/slots.js';
	import type { Box } from '#lib/box/types.js';
	import { m } from '#lib/paraglide/messages.js';
	import Field from './Field.svelte';

	let { sf, highlight = $bindable(null) }: { sf: SuperForm<Box>; highlight: number | null } =
		$props();
	// svelte-ignore state_referenced_locally
	const { form } = sf;

	let list: HTMLElement;
	const focusIn = async (selector: string) => {
		await tick();
		list.querySelector<HTMLElement>(selector)?.focus();
	};

	const add = () => {
		$form.slots = addSlot($form.slots);
		void focusIn(`[data-slot-depth="${$form.slots.length - 1}"]`);
	};
	const move = (i: number, dir: -1 | 1) => {
		$form.slots = moveSlot($form.slots, i, dir);
		// Keep keyboard focus on the same button of the moved row.
		void focusIn(
			`[data-move="${i + dir}-${dir}"]:not(:disabled), [data-move="${i + dir}-${-dir}"]`
		);
	};
</script>

<div bind:this={list}>
	<ol class="divide-y divide-border border-y">
		{#each $form.slots.keys() as i (i)}
			<li
				class="grid grid-cols-[2.5rem_minmax(0,1fr)_6.75rem] items-start gap-x-2 gap-y-1 py-2 transition-colors sm:grid-cols-[2.5rem_minmax(0,1fr)_6.75rem_auto] {highlight ===
				i
					? 'bg-accent'
					: ''}"
				onmouseenter={() => (highlight = i)}
				onmouseleave={() => (highlight = null)}
				onfocusin={() => (highlight = i)}
				onfocusout={() => (highlight = null)}
			>
				<!-- Slot tile: the box's 8 mm chamfer. -->
				<span
					class="chamfer-edge grid size-10 place-items-center font-heading text-xl font-bold tabular-nums [--edge-color:var(--edge)] [--fill:color-mix(in_oklch,var(--primary)_22%,var(--card))]"
				>
					{i + 1}
				</span>
				<Field
					form={sf}
					name={`slots[${i}].name` as FormPathLeaves<Box>}
					label={m.slot_name_label({ n: i + 1 })}
					hideLabel
					placeholder={m.slot_placeholder({ n: i + 1 })}
					class="contents"
					controlClass="col-start-2 row-start-1"
					errorClass="col-span-2 col-start-2 mt-0"
				/>
				<Field
					form={sf}
					name={`slots[${i}].depth` as FormPathLeaves<Box>}
					label={m.slot_depth_label({ n: i + 1 })}
					hideLabel
					number
					unit
					decimals={1}
					inputAttrs={{ 'data-slot-depth': String(i) }}
					class="contents"
					controlClass="col-start-3 row-start-1"
					errorClass="col-span-2 col-start-2 mt-0"
				/>
				<!-- Phones: a second line under the fields, still 40 px targets. -->
				<div
					class="col-span-2 col-start-2 row-start-2 flex h-10 items-center justify-end sm:col-span-1 sm:col-start-4 sm:row-start-1"
				>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						aria-label={m.slot_move_up({ n: i + 1 })}
						data-move="{i}--1"
						disabled={i === 0}
						onclick={() => move(i, -1)}
					>
						<ArrowUpIcon />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						aria-label={m.slot_move_down({ n: i + 1 })}
						data-move="{i}-1"
						disabled={i === $form.slots.length - 1}
						onclick={() => move(i, 1)}
					>
						<ArrowDownIcon />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						aria-label={m.slot_remove({ n: i + 1 })}
						disabled={$form.slots.length === 1}
						onclick={() => ($form.slots = removeSlot($form.slots, i))}
					>
						<XIcon />
					</Button>
				</div>
			</li>
		{/each}
	</ol>
	<Button
		type="button"
		variant="outline"
		class="mt-3"
		disabled={$form.slots.length >= MAX_SLOTS}
		onclick={add}
	>
		<PlusIcon />{m.slot_add()}
	</Button>
</div>
