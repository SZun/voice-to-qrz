<script lang="ts">
	import type { Mode } from './mode';
	import Manual from './Manual.svelte';
	let {
		mode,
		call,
		last = '',
		letters = true,
		level = 0,
		fallback = false,
		open = () => {},
		edit = () => {},
		retry = () => {},
		remote = () => {}
	}: {
		mode: Mode;
		call: string;
		last?: string;
		letters?: boolean;
		level?: number;
		fallback?: boolean;
		open?: (call: string) => void;
		edit?: (call: string) => void;
		retry?: () => void;
		remote?: () => void;
	} = $props();
	const labels: Record<Mode, string> = {
		listening: 'Listening…',
		review: 'Did you say this?',
		opening: 'Opened QRZ',
		checking: 'Checking QRZ…',
		missing: 'Busted call sign',
		retry: 'Busted call sign',
		manual: '',
		loading: 'Preparing voice lookup…',
		gesture: 'Tap anywhere to begin',
		unavailable: 'Voice lookup unavailable',
		denied: 'Microphone access is blocked',
		blocked: 'Open the profile manually',
		offline: 'You’re offline'
	};
</script>

<section class="grid min-w-0 gap-5" aria-label="Lookup">
	{#if mode === 'gesture'}
		<button class="gesture text-left text-2xl font-semibold" onclick={retry}>
			{labels.gesture}
		</button>
	{:else if mode === 'retry' || mode === 'missing'}
		<p role="alert" class="text-xl font-semibold text-red-700 dark:text-red-400">
			Busted call sign
		</p>
		<p>
			{mode === 'missing' ? 'QRZ found no matching call.' : 'Listening stopped.'} Choose Retry to speak
			again or Edit to type the call sign.
		</p>
	{:else if mode !== 'manual'}
		<p role="status" class="text-xl font-medium">{labels[mode]}</p>
	{/if}
	{#if mode === 'listening'}
		<div aria-hidden="true" class="flex h-12 max-w-72 items-center gap-[3px]">
			{#each Array.from({ length: 41 }, (_, i) => i) as i (i)}
				<span
					class="h-1 flex-1 rounded-full bg-current motion-safe:transition-[height]"
					style:height={4 +
						level * 42 * Math.abs(Math.sin(i * 1.8) * Math.sin((i * Math.PI) / 40)) +
						'px'}
				></span>
			{/each}
		</div>
		{#if !call}
			<p class="text-lg">
				{letters
					? 'Spell one call sign, then pause. For example, “K four R X”.'
					: 'Use radio phonetics, then pause. For example, “Kilo four Romeo X-ray”.'}
			</p>
			{#if last}<p>Last lookup</p>{/if}
		{/if}
	{/if}
	{#if ['review', 'listening', 'opening', 'checking', 'missing', 'retry', 'blocked'].includes(mode) && (call || (mode === 'listening' && last))}
		<strong class="display font-mono tracking-tight" class:long={(call || last).length > 6}>
			{call || last}
		</strong>
	{/if}
	{#if mode === 'denied'}<p>
			Allow microphone access in your browser settings and reload, or type below.
		</p>{/if}
	{#if mode === 'offline'}<p>Reconnect to open QRZ, then try again.</p>{/if}
	{#if mode === 'unavailable'}
		<p>Check your microphone and connection, or type a call sign.</p>
		{#if fallback}
			<p>Browser recognition may send your audio to a remote service.</p>
			<button class="action" onclick={remote}>Use browser recognition</button>
		{/if}
	{/if}
	{#if mode === 'blocked'}<a class="action" href={`https://www.qrz.com/db/${call}`}>
			Open QRZ
		</a>{/if}
	{#if ['manual', 'unavailable', 'denied', 'offline'].includes(mode)}
		<Manual initial={call} {open} />
	{/if}
	<div class="flex flex-wrap gap-2">
		{#if mode === 'opening'}<button class="action primary" onclick={retry}>Next lookup</button>{/if}
		{#if mode === 'review'}<button class="action primary" onclick={() => open(call)}>
				Open QRZ
			</button>{/if}
		{#if mode === 'retry' || mode === 'missing' || mode === 'review'}<button
				class="action"
				onclick={() => edit(call)}
			>
				Edit
			</button>{/if}
		{#if ['manual', 'review', 'missing', 'retry', 'blocked', 'unavailable', 'offline'].includes(mode)}
			<button class="action" onclick={retry}>{mode === 'manual' ? 'Cancel' : 'Retry'}</button>
		{:else if mode !== 'opening' && mode !== 'denied'}
			<button class="action" onclick={() => edit('')}>Type a call sign</button>
		{/if}
		{#if mode === 'listening' && call}<button class="action" onclick={retry}>Cancel</button>{/if}
	</div>
</section>

<style>
	section {
		container-type: inline-size;
	}
	.display {
		font-size: min(25cqw, 7rem);
		line-height: 1.1;
	}
	.long {
		font-size: 16cqw;
	}
	.gesture::after {
		content: '';
		position: fixed;
		inset: 0;
	}
	.action {
		position: relative;
		border: 1px solid #888;
		border-radius: 10px;
		padding: 12px 16px;
		cursor: pointer;
	}
	.primary {
		color: Canvas;
		background: CanvasText;
	}
</style>
