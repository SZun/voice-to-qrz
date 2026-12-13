import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			paths: { base: '/voice-to-qrz' },
			adapter: adapter()
		})
	],
	test: {
		coverage: {
			include: ['src/lib/callsign/*.ts', 'src/lib/lookup/*.ts'],
			exclude: ['**/*.test.ts'],
			thresholds: {
				'src/lib/callsign/interpret.ts': { branches: 100 },
				'src/lib/callsign/validate.ts': { branches: 95 },
				'src/lib/lookup/decision.ts': { branches: 95 },
				'src/lib/lookup/navigate.ts': { branches: 95 }
			}
		},
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				resolve: { conditions: ['browser'] },
				test: { name: 'client', environment: 'jsdom', include: ['src/**/*.svelte.test.ts'] }
			},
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
});
