<script lang="ts">
	import * as Select from '#lib/components/ui/select/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { GAMES } from '#lib/presets/presets.js';
	import { m } from '#lib/paraglide/messages.js';

	let { onpick }: { onpick: (gameId: string, presetId: string) => void } = $props();
</script>

<div>
	<Label for="preset" class="mb-1.5">{m.preset_label()}</Label>
	<!-- Always shows the placeholder: choosing a preset is an action, not a state. -->
	<Select.Root
		type="single"
		value=""
		onValueChange={(v: string) => {
			const [g, p] = v.split('/');
			onpick(g, p);
		}}
	>
		<Select.Trigger id="preset" class="w-full">{m.preset_placeholder()}</Select.Trigger>
		<Select.Content>
			{#each GAMES as game (game.id)}
				<Select.Group>
					<Select.GroupHeading>{game.name}</Select.GroupHeading>
					{#each game.presets as preset (preset.id)}
						<Select.Item value={`${game.id}/${preset.id}`} label={preset.name}>
							{preset.name}
						</Select.Item>
					{/each}
				</Select.Group>
			{/each}
		</Select.Content>
	</Select.Root>
</div>
