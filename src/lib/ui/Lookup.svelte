<script lang="ts">
	import { profileUrl } from '../lookup/navigate';
	let raw = $state('');
	let invalid = $state(false);
	function submit(event: SubmitEvent) {
		event.preventDefault();
		const url = profileUrl(raw);
		if (!url) {
			invalid = true;
			return;
		}
		window.location.assign(url);
	}
</script>

<form onsubmit={submit} class="grid gap-5">
	<label for="call" class="text-2xl font-medium tracking-tight">Call sign</label>
	<input
		id="call"
		bind:value={raw}
		oninput={() => (invalid = false)}
		aria-invalid={invalid}
		aria-describedby={invalid ? 'error' : undefined}
		autocomplete="off"
		spellcheck="false"
		autocapitalize="characters"
		placeholder="W1AW"
		class="w-full rounded-xl border border-neutral-500 px-4 py-3 font-mono text-5xl font-semibold uppercase placeholder:text-neutral-500 sm:text-6xl"
	/>
	{#if invalid}
		<p id="error" role="alert" class="text-lg text-red-700 dark:text-red-400">
			<strong>Busted call sign</strong> — Enter one call sign with letters and numbers, such as W1AW.
		</p>
	{/if}
	<button
		type="submit"
		class="min-h-14 cursor-pointer rounded-xl bg-black px-6 text-lg font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
	>
		Open QRZ
	</button>
</form>
