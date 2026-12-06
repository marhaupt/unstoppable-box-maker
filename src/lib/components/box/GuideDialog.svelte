<script lang="ts">
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { headerButton } from './header-button.js';

	const steps = [
		m.guide_step_1,
		m.guide_step_2,
		m.guide_step_3,
		m.guide_step_4,
		m.guide_step_5,
		m.guide_step_6
	];
</script>

<Dialog.Root>
	<Dialog.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="outline" class={headerButton}>
				<BookOpenIcon aria-hidden="true" /><span class="max-sm:sr-only">{m.guide_open()}</span>
			</Button>
		{/snippet}
	</Dialog.Trigger>
	<Dialog.Content class="max-h-[80dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title class="text-xl">{m.guide_title()}</Dialog.Title>
			<Dialog.Description class="sr-only">{m.guide_title()}</Dialog.Description>
		</Dialog.Header>
		<ol class="list-decimal space-y-3 pl-5 marker:font-semibold marker:text-primary">
			{#each steps as step, i (i)}
				<li class="pl-1">{step()}</li>
			{/each}
		</ol>
	</Dialog.Content>
</Dialog.Root>
