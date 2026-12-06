<script lang="ts">
	import { ModeWatcher } from 'mode-watcher';
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<ModeWatcher />
<!-- Bottom left, above the footer, so it never covers the supports note under the actions; on phones above the sticky bar. -->
<Toaster
	position="bottom-left"
	offset={{ bottom: '3.5rem', left: '1.5rem' }}
	mobileOffset={{ bottom: '8.5rem' }}
/>
<Tooltip.Provider>
	{@render children()}
</Tooltip.Provider>
