<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { RELEASES } from '#lib/whatsnew/releases.js';
</script>

<Dialog.Root>
	<Dialog.Trigger
		class="underline underline-offset-4 hover:text-foreground noapp:inline-flex noapp:min-h-10 noapp:items-center"
		title={m.whatsnew_open()}
	>
		v{__APP_VERSION__}
	</Dialog.Trigger>
	<Dialog.Content class="max-h-[80dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{m.whatsnew_title()}</Dialog.Title>
			<Dialog.Description class="sr-only">{m.whatsnew_title()}</Dialog.Description>
		</Dialog.Header>
		{#each RELEASES as r (r.version)}
			<section class="space-y-2">
				<h3 class="text-xl">{m.whatsnew_release({ version: r.version, date: r.date })}</h3>
				<ul class="space-y-2">
					{#each r.notes as note, i (i)}
						<li>
							<p class="font-medium">{note.title()}</p>
							<p class="text-muted-foreground">{note.body()}</p>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</Dialog.Content>
</Dialog.Root>
