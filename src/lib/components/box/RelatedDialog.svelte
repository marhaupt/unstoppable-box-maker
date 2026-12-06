<script lang="ts">
	import BoxesIcon from '@lucide/svelte/icons/boxes';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { RELATED } from '#lib/related/related.js';
	import { headerButton } from './header-button.js';
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the only link is an external URL -->
<Dialog.Root>
	<Dialog.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="outline" class={headerButton}>
				<BoxesIcon aria-hidden="true" /><span class="max-sm:sr-only">{m.related_open()}</span>
			</Button>
		{/snippet}
	</Dialog.Trigger>
	<Dialog.Content class="max-h-[80dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{m.related_title()}</Dialog.Title>
			<Dialog.Description>{m.related_intro()}</Dialog.Description>
		</Dialog.Header>
		<ul class="space-y-3">
			{#each RELATED as item (item.title)}
				<li class="space-y-1 border p-3">
					<p class="flex flex-wrap items-center gap-2 font-medium">
						{#if item.url}
							<a
								href={item.url}
								target="_blank"
								rel="noopener"
								class="inline-flex items-center gap-1.5 underline underline-offset-4"
							>
								{item.title}<ExternalLinkIcon class="size-3.5" aria-hidden="true" />
							</a>
						{:else}
							{item.title}
						{/if}
						{#if item.status === 'wip'}<Badge variant="secondary">{m.related_wip()}</Badge>{/if}
					</p>
					<p class="text-muted-foreground">{item.description}</p>
				</li>
			{/each}
		</ul>
	</Dialog.Content>
</Dialog.Root>
