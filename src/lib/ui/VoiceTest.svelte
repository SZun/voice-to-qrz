<script lang="ts">
	import { onMount } from 'svelte';
	import { listen } from '../voice/listen';
	import {
		profileKey,
		parseProfile,
		canSave,
		fit,
		training,
		checks,
		score,
		defaults,
		type Sample,
		type Profile
	} from '../voice/profile';
	const calls = [...training, ...checks];
	let rows = $state<Sample[]>([]);
	let current = $state<Sample | null>(null);
	let active = $state<Profile | null>(null);
	let message = $state('');
	let level = $state(0);
	let stage = $state<'intro' | 'loading' | 'speak' | 'heard' | 'error' | 'results' | 'saved'>(
		'intro'
	);
	let tuned = $derived(rows.length >= training.length ? fit(rows.slice(0, training.length)) : null);
	let validation = $derived(rows.slice(training.length));
	let controller: AbortController | undefined;
	let timeout: ReturnType<typeof setTimeout>;
	function stop() {
		clearTimeout(timeout);
		controller?.abort();
		controller = undefined;
		level = 0;
	}
	function fail(reason: string) {
		stop();
		message = reason;
		stage = 'error';
	}
	function start() {
		stop();
		current = null;
		message = '';
		stage = 'loading';
		controller = new AbortController();
		const signal = controller.signal;
		const expected = calls[rows.length];
		void listen(signal, {
			profile: tuned ?? { letters: false, threshold: 0.004 },
			ready() {
				if (signal.aborted) return;
				stage = 'speak';
				timeout = setTimeout(
					() =>
						fail(
							'No clear pause detected. Move closer to the microphone and pause after the call.'
						),
					16000
				);
			},
			level: (value) => (level = value),
			partial: () => {},
			fail: (reason) =>
				fail(
					reason === 'gesture'
						? 'Tap Try again to activate the microphone.'
						: reason === 'denied'
							? 'Allow microphone access in your browser, then try again.'
							: 'Check your microphone and internet connection, then try again.'
				),
			finish: () => fail('Could not measure the microphone. Please try again.'),
			measure(value) {
				if (signal.aborted) return;
				stop();
				current = { ...value, expected };
				stage = 'heard';
			}
		});
	}
	function next() {
		if (!current) return;
		rows.push(current);
		if (rows.length === calls.length) stage = 'results';
		else start();
	}
	function restart() {
		stop();
		message = '';
		rows = [];
		current = null;
		stage = 'intro';
	}
	function save(settings: Profile | null) {
		try {
			if (settings) localStorage.setItem(profileKey, JSON.stringify(settings));
			else localStorage.removeItem(profileKey);
			active = settings;
			restart();
			if (settings) stage = 'saved';
		} catch {
			message = 'This browser blocked storage. Allow site data and try again.';
		}
	}
	onMount(() => {
		try {
			active = parseProfile(localStorage.getItem(profileKey));
		} catch {
			active = null;
		}
		function pause() {
			if (document.hidden && controller)
				fail('The microphone paused while you were away. Try again.');
		}
		document.addEventListener('visibilitychange', pause);
		return () => {
			stop();
			document.removeEventListener('visibilitychange', pause);
		};
	});
</script>

<div class="mx-auto grid max-w-xl gap-6 py-9 sm:py-16">
	<div class="flex items-center justify-between gap-3">
		<h2 class="text-3xl font-semibold tracking-tight">Voice test</h2>
		{#if stage !== 'intro' && stage !== 'saved'}<button onclick={restart}>Start over</button>{/if}
	</div>
	{#if stage === 'intro' || stage === 'saved'}
		{#if active}
			<p role="status">
				{stage === 'saved' ? 'Saved on this device.' : 'Using your voice settings.'}
				{active.letters ? 'Spelled letters' : 'Radio phonetics'} · {active.threshold <
				defaults.threshold
					? 'Higher sensitivity'
					: 'Standard sensitivity'}
			</p>
		{/if}
		<p>
			Say eight short call signs the way you normally would. Use the same style throughout, such as
			“Whiskey One Alpha Whiskey” or “W One A W”.
		</p>
		<p>
			Start in a quiet spot. The first four calls tune the microphone and vocabulary. The next four
			check the result. For individual letters, leave a short beat between characters and pause for
			a full second only at the end.
		</p>
		<p class="text-base text-neutral-600 dark:text-neutral-400">
			Audio stays on this device. No recordings, transcripts or QRZ lookups. You choose whether to
			save your settings in this browser.
		</p>
		<button class="primary" onclick={start}>Start voice test</button>
		{#if active}<button onclick={() => save(null)}>Reset voice settings</button>{/if}
	{:else if stage === 'results' && tuned}
		<div>
			<p>Exact matches on the four check calls</p>
			<strong class="text-5xl">{score(tuned, validation)} of 4</strong>
			<p class="mt-4">
				{tuned.letters ? 'Spelled letters' : 'Radio phonetics'} · {tuned.threshold <
				defaults.threshold
					? 'Higher sensitivity'
					: 'Standard sensitivity'}
			</p>
		</div>
		<table>
			<thead><tr><th>Call</th><th>Radio</th><th>Letters</th></tr></thead>
			<tbody>
				{#each validation as row (row.expected)}<tr>
						<th>{row.expected}</th><td>{row.radio ?? '—'}</td><td>{row.letters ?? '—'}</td>
					</tr>{/each}
			</tbody>
		</table>
		<details>
			<summary class="cursor-pointer py-2 font-semibold">Spelled letter details</summary>
			<p class="text-base">
				The English and letter recognizers heard the same audio. A dash means no valid call. The
				last column shows what a lookup in spelled mode would do.
			</p>
			<table class="w-full table-fixed text-sm wrap-anywhere sm:text-base">
				<thead><tr><th>Call</th><th>English</th><th>Letters</th><th>Lookup</th></tr></thead>
				<tbody>
					{#each validation as row (row.expected)}
						{@const d = row.details}
						<tr>
							<th>{row.expected}</th><td>{d?.english ?? '—'}</td><td>{d?.spelled ?? '—'}</td>
							<td>
								{d?.action === 'open' ? 'Open' : d?.action === 'review' ? 'Confirm' : 'Retry'}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</details>
		{#if canSave(tuned, validation)}
			<button class="primary" onclick={() => save(tuned)}>Save on this device</button>
		{:else}
			<p>
				These settings didn’t pass the check. Nothing changed. If letters ran together, try a short
				beat between them.
			</p>
		{/if}
	{:else}
		<div>
			<p>{tuned ? 'Checking' : 'Tuning'} · {rows.length + 1} of {calls.length}</p>
			<progress
				class="w-full accent-current"
				max={calls.length}
				value={rows.length + Number(stage === 'heard')}
			></progress>
		</div>
		<div aria-live="polite">
			<p>
				{stage === 'loading'
					? 'Preparing microphone…'
					: stage === 'speak'
						? 'Say this call sign, then pause'
						: stage === 'heard'
							? 'You were asked to say'
							: 'Call sign'}
			</p>
			<strong class="block font-mono text-[clamp(2rem,13vw,5rem)] leading-tight tracking-tight">
				{calls[rows.length]}
			</strong>
		</div>
		{#if stage === 'speak' || stage === 'loading'}
			{#if stage === 'speak'}<meter
					class="w-full"
					aria-label="Voice level"
					min="0"
					max="1"
					value={level}
				></meter>{/if}
			<button onclick={() => fail('Microphone stopped. Try again when ready.')}>Stop</button>
		{:else if stage === 'heard' && current}
			<div class="grid grid-cols-2 gap-2 border-y border-neutral-400 py-4">
				<span>Radio heard</span><b>{current.radio ?? 'No match'}</b>
				<span>Letters heard</span><b>{current.letters ?? 'No match'}</b>
			</div>
			<p class="text-base">
				Keep a misheard result. Repeat only if you misspoke or were interrupted.
			</p>
			<button class="primary" onclick={next}>
				{rows.length + 1 === calls.length ? 'See results' : 'Next call'}
			</button>
			<button onclick={start}>Repeat this call</button>
		{:else if stage === 'error'}<button class="primary" onclick={start}>Try again</button>{/if}
	{/if}
	{#if message}<p role="alert" class="text-red-700 dark:text-red-400">{message}</p>{/if}
</div>

<style>
	p {
		font-size: 1.125rem;
		line-height: 1.55;
	}
	button {
		border: 1px solid #858585;
		border-radius: 10px;
		padding: 10px 14px;
		min-height: 48px;
		font-weight: 600;
		cursor: pointer;
	}
	.primary {
		background: CanvasText;
		color: Canvas;
		border-color: CanvasText;
	}
	th,
	td {
		text-align: left;
		padding: 10px 0;
		border-bottom: 1px solid #8886;
	}
</style>
