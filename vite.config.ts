import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig(({ command }) => ({
	// package.json is the single source of truth for the version shown in the footer.
	define: { __APP_VERSION__: JSON.stringify(pkg.version) },
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			// Hashes for the inline hydration script and styles; written into a <meta> tag because the
			// pages are prerendered. frame-ancestors and the other headers are in vercel.json.
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['none'],
					// The two hashes are mode-watcher's inline theme script and svelte-sonner's injected
					// style; e2e/csp.test.ts fails with the new hash when a dependency update changes them.
					'script-src': [
						'self',
						'wasm-unsafe-eval',
						'sha256-Cr3r+iKjDTUxJaxM3r/Iq0ow6clOB9AqoT6j0wMFMIM=',
						// Dev serves an unminified copy of that script; blocked, the dark class arrived only
						// after hydration and every dev reload flashed light.
						...(command === 'serve'
							? (['sha256-94WxU203ItVdYeuHa4UBPQzWANAxvaHV/BgTnRrE/14='] as const)
							: [])
					],
					'style-src': ['self', 'sha256-OWM7eqRFZQb+Ir51EYZz6GAUUG4Oy2fNwCWX0peasbE='],
					'style-src-attr': ['unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					'font-src': ['self'],
					'connect-src': ['self'],
					'manifest-src': ['self'],
					'base-uri': ['none'],
					'form-action': ['self'],
					'object-src': ['none']
				}
			}
		}),

		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			// Physical files: the default virtual modules exist only inside the Vite process that
			// compiled them, so a build, test run or `prepare` overwriting the outdir broke a running dev server.
			outputStructure: 'message-modules',
			emitTsDeclarations: true
		})
	],
	// A build writes build/ and .svelte-kit/output; without this the dev server reloads the page on each one.
	server: { watch: { ignored: ['**/build/**', '**/.svelte-kit/output/**'] } },
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
}));
