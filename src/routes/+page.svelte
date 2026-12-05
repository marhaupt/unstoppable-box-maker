<script lang="ts">
	import { toggleMode } from 'mode-watcher';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.app_title()}</title>
</svelte:head>

<div class="flex min-h-screen flex-col">
	<header class="flex items-center justify-between border-b px-6 py-3">
		<h1 class="text-3xl">{m.app_title()}</h1>
		<Button onclick={toggleMode} variant="outline" size="icon" aria-label={m.theme_toggle()}>
			<SunIcon class="dark:hidden" />
			<MoonIcon class="hidden dark:block" />
		</Button>
	</header>
	<main class="flex-1"></main>
	<footer class="border-t px-6 py-3 text-sm text-muted-foreground">{m.footer_disclaimer()}</footer>
</div>
