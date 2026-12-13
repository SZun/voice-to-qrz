<script lang="ts">
	import Lookup from '../lib/ui/Lookup.svelte';
</script>

<svelte:head><title>Voice to QRZ</title></svelte:head>
<div class="mx-auto max-w-5xl px-6 sm:px-12">
	<header class="flex items-center gap-3 border-b border-neutral-200 py-6 dark:border-neutral-800">
		<svg
			width="32"
			height="32"
			viewBox="0 0 32 32"
			fill="none"
			stroke="currentColor"
			stroke-width="2.4"
			stroke-linecap="round"
			aria-hidden="true"
		>
			<path
				d="M5 6Q-2 14 5 22M10 10Q6 14 10 18M27 6Q34 14 27 22M22 10Q26 14 22 18M11 28L16 14L21 28M13 24H19"
			/><circle cx="16" cy="14" r="2" />
		</svg>
		<h1 class="text-xl font-semibold tracking-tight">Voice to QRZ</h1>
	</header>
	<main class="max-w-lg py-[15vh]"><Lookup /></main>
</div>
