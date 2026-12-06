<script lang="ts">
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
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

<Sheet.Root>
	<Sheet.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="outline" class={headerButton}>
				<BookOpenIcon aria-hidden="true" /><span class="max-sm:sr-only">{m.guide_open()}</span>
			</Button>
		{/snippet}
	</Sheet.Trigger>
	<Sheet.Content>
		<Sheet.Header>
			<Sheet.Title class="text-2xl">{m.guide_title()}</Sheet.Title>
			<Sheet.Description class="sr-only">{m.guide_title()}</Sheet.Description>
		</Sheet.Header>
		<ol class="list-decimal space-y-3 pl-5 marker:font-semibold marker:text-primary">
			{#each steps as step, i (i)}
				<li class="pl-1">{step()}</li>
			{/each}
		</ol>
	</Sheet.Content>
</Sheet.Root>
