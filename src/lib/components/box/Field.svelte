<script lang="ts">
	import { Control, Field, FieldErrors, Label } from 'formsnap';
	import { formFieldProxy, type FormPathLeaves, type SuperForm } from 'sveltekit-superforms';
	import { Input } from '#lib/components/ui/input/index.js';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import { Button } from '#lib/components/ui/button/index.js';
	import { isChanged } from '#lib/box/changed.js';
	import { m } from '#lib/paraglide/messages.js';
	import { errorText } from '#lib/messages.js';
	import type { Box } from '#lib/box/types.js';

	interface Props {
		form: SuperForm<Box>;
		name: FormPathLeaves<Box>;
		label: string;
		hideLabel?: boolean;
		number?: boolean;
		/** Decimals shown in a number field. */
		decimals?: number;
		unit?: boolean;
		placeholder?: string;
		class?: string;
		/** Classes of the input box, e.g. to place it in a grid. */
		controlClass?: string;
		/** Classes of the error list, e.g. to place it under a grid row. */
		errorClass?: string;
		/** Extra attributes for the input, e.g. a data attribute to find it. */
		inputAttrs?: Record<string, string>;
		/** Advanced fields: highlights a value that differs from this default and offers a reset. */
		defaultValue?: number;
		/** Shown but not editable (still focusable, unlike disabled). */
		readonly?: boolean;
	}
	let {
		form,
		name,
		label,
		hideLabel = false,
		number = false,
		decimals = 1,
		unit = false,
		placeholder,
		class: className,
		controlClass,
		errorClass,
		inputAttrs,
		defaultValue,
		readonly = false
	}: Props = $props();

	// The field is keyed by its path in every parent list, so `name` never changes per instance.
	// svelte-ignore state_referenced_locally
	const { value } = formFieldProxy(form, name);

	// mm fields are text inputs so the locale never changes the separator: typing accepts "," or
	// ".", the shown value is always a dot with `decimals` places (a trailing zero of the second
	// place is dropped, so 17.60 shows as 17.6).
	let typing = $state<string | null>(null);
	const show = (n: unknown) => {
		if (typeof n !== 'number' || !Number.isFinite(n)) return '';
		const s = n.toFixed(decimals);
		return decimals > 1 && s.endsWith('0') ? s.slice(0, -1) : s;
	};
	const changed = $derived(defaultValue !== undefined && isChanged($value, defaultValue));
	const reset = () => {
		typing = null;
		$value = defaultValue as never;
	};
	const type = (e: Event & { currentTarget: HTMLInputElement }) => {
		typing = e.currentTarget.value;
		const t = typing.trim().replace(',', '.');
		// Anything that is not a plain number is left invalid (null) for the schema to report.
		$value = (/^\d*\.?\d*$/.test(t) && t !== '' && t !== '.' ? Number(t) : null) as never;
	};
</script>

<Field {form} {name}>
	<div class={className}>
		<Control>
			{#snippet children({ props })}
				<Label class="{hideLabel ? 'sr-only' : 'mb-1.5 block'} text-sm leading-none font-medium">
					{label}
				</Label>
				<div class="relative {controlClass}">
					{#if number}
						<Input
							{...props}
							{...inputAttrs}
							value={typing ?? show($value)}
							type="text"
							inputmode="decimal"
							autocomplete="off"
							oninput={type}
							{readonly}
							onblur={() => (typing = null)}
							class="{unit
								? 'pr-10 font-heading text-2xl font-semibold tabular-nums md:text-2xl'
								: ''} {changed ? 'border-edge shadow-[inset_0_0_0_1px_var(--edge)]' : ''} {readonly
								? 'cursor-default border-dashed bg-muted/50 text-muted-foreground'
								: ''}"
						/>
					{:else}
						<Input {...props} {...inputAttrs} bind:value={$value as string} {placeholder} />
					{/if}
					{#if unit}
						<span
							class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-base text-muted-foreground"
							aria-hidden="true"
						>
							{m.unit_mm()}
						</span>
					{/if}
				</div>
			{/snippet}
		</Control>
		{#if changed && defaultValue !== undefined}
			<p class="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
				{m.field_default({ value: show(defaultValue) })}
				<Button
					type="button"
					variant="ghost"
					size="icon-xs"
					class="relative after:absolute after:-inset-2"
					aria-label={m.field_reset({ label })}
					onclick={reset}
				>
					<RotateCcwIcon />
				</Button>
			</p>
		{/if}
		<FieldErrors class="{errorClass ?? 'mt-1'} text-sm text-destructive">
			{#snippet children({ errors, errorProps })}
				{#each errors as e (e)}
					<p {...errorProps}>{errorText(e)}</p>
				{/each}
			{/snippet}
		</FieldErrors>
	</div>
</Field>
