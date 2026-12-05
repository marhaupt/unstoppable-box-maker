<script lang="ts">
	import { Control, Field, FieldErrors, Label } from 'formsnap';
	import { formFieldProxy, type FormPathLeaves, type SuperForm } from 'sveltekit-superforms';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { errorText } from '#lib/messages.js';
	import type { Box } from '#lib/box/types.js';

	interface Props {
		form: SuperForm<Box>;
		name: FormPathLeaves<Box>;
		label: string;
		hideLabel?: boolean;
		number?: boolean;
		/** Decimals shown after leaving a number field. */
		decimals?: number;
		unit?: boolean;
		placeholder?: string;
		class?: string;
		/** Extra attributes for the input, e.g. a data attribute to find it. */
		inputAttrs?: Record<string, string>;
	}
	let {
		form,
		name,
		label,
		hideLabel = false,
		number = false,
		decimals,
		unit = false,
		placeholder,
		class: className,
		inputAttrs
	}: Props = $props();

	// The field is keyed by its path in every parent list, so `name` never changes per instance.
	// svelte-ignore state_referenced_locally
	const { value } = formFieldProxy(form, name);

	const pad = (e: FocusEvent & { currentTarget: HTMLInputElement }) => {
		const el = e.currentTarget;
		if (decimals !== undefined && el.value !== '' && Number.isFinite(Number(el.value)))
			el.value = Number(el.value).toFixed(decimals);
	};
</script>

<Field {form} {name}>
	<div class={className}>
		<Control>
			{#snippet children({ props })}
				<Label class="{hideLabel ? 'sr-only' : 'mb-1.5 block'} text-sm leading-none font-medium">
					{label}
				</Label>
				<div class="relative">
					{#if number}
						<Input
							{...props}
							{...inputAttrs}
							bind:value={$value as number}
							type="number"
							step="0.1"
							inputmode="decimal"
							onblur={pad}
							class={unit ? 'pr-10 font-heading text-lg tabular-nums' : ''}
						/>
					{:else}
						<Input {...props} {...inputAttrs} bind:value={$value as string} {placeholder} />
					{/if}
					{#if unit}
						<span
							class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
							aria-hidden="true"
						>
							{m.unit_mm()}
						</span>
					{/if}
				</div>
			{/snippet}
		</Control>
		<FieldErrors class="mt-1 text-sm text-destructive">
			{#snippet children({ errors, errorProps })}
				{#each errors as e (e)}
					<p {...errorProps}>{errorText(e)}</p>
				{/each}
			{/snippet}
		</FieldErrors>
	</div>
</Field>
