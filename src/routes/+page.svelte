<script lang="ts">
	import { onMount } from 'svelte';
	import { defaults, profileKey, parseProfile } from '../lib/voice/profile';
	import type { Mode } from '../lib/ui/mode';
	import Lookup from '../lib/ui/Lookup.svelte';
	import History from '../lib/ui/History.svelte';
	import QrzCheck from '../lib/ui/QrzCheck.svelte';
	import { checkProfile, type Connection } from '../lib/lookup/qrz';
	import { validate } from '../lib/callsign/validate';
	import { navigate } from '../lib/lookup/navigate';
	import { decide } from '../lib/lookup/decision';
	import { recent, type Entry } from '../lib/lookup/history';
	import { listen } from '../lib/voice/listen';
	import { createAttempt } from '../lib/voice/session';
	import { browserListen, browserEngine } from '../lib/voice/browser';

	let profile = $state(defaults);
	let mode = $state<Mode>('loading'),
		call = $state(''),
		level = $state(0);
	let entries = $state<Entry[]>([]),
		fallback = $state(false),
		theme = $state('system');
	let cancel = () => {};
	function stop() {
		cancel();
		level = 0;
	}
	function save(key: string, value: string) {
		try {
			localStorage.setItem(key, value);
		} catch {
			/* Use the current page's memory when storage is unavailable. */
		}
	}
	function setTheme(value: string) {
		theme = value;
		document.documentElement.dataset.theme = value;
		save('qrz.theme', theme);
	}
	function edit(value: string) {
		stop();
		mode = 'manual';
		call = value;
	}
	let settings = $state(false);
	let connection = $state<Connection | null>(null);
	let expired = $state(false);
	function showSettings() {
		stop();
		settings = true;
	}
	function finishSettings(value: Connection | null) {
		connection = value;
		expired = false;
		settings = false;
		if (['listening', 'loading', 'opening', 'checking', 'gesture'].includes(mode)) begin();
	}
	async function open(value: string) {
		stop();
		call = value;
		if (!navigator.onLine) {
			mode = 'offline';
			return;
		}
		if (!validate(value)) {
			mode = 'retry';
			return;
		}
		if (connection) {
			mode = 'checking';
			const controller = new AbortController();
			cancel = () => controller.abort();
			const check = await checkProfile(value, connection.key, controller.signal);
			if (controller.signal.aborted || document.hidden) return;
			if (check === 'missing') {
				mode = 'missing';
				return;
			}
			if (check === 'expired') {
				connection = null;
				expired = true;
			}
		}
		mode = 'opening';
		const at = Date.now();
		entries = recent([{ call, at }, ...entries], at);
		save('qrz.recent', JSON.stringify(entries));
		const link = navigate(
			call,
			() => window.open('about:blank', '_blank'),
			(url) => location.assign(url)
		);
		if (link) mode = 'blocked';
	}
	function begin(useBrowser = false) {
		stop();
		if (document.hidden || settings) return;
		call = '';
		mode = 'loading';
		const controller = new AbortController();
		const { signal } = controller;
		const attempt = createAttempt(
			() => controller.abort(),
			(e) => {
				call = e.call ?? e.draft ?? '';
				const decision = decide(e);
				if (decision === 'open') void open(call);
				else if (decision === 'review') mode = 'review';
				else mode = 'retry';
			}
		);
		cancel = attempt.cancel;
		function fail(reason: 'gesture' | 'denied' | 'unavailable') {
			if (signal.aborted) return;
			stop();
			call = '';
			mode = reason;
			fallback = !useBrowser && !!browserEngine();
		}
		const partial = (value: string) => {
			if (!signal.aborted) call = value;
		};
		const Engine = browserEngine();
		if (useBrowser && Engine) {
			try {
				mode = 'listening';
				const abort = browserListen(Engine, partial, attempt.accept, () => fail('unavailable'));
				signal.addEventListener('abort', abort, { once: true });
			} catch {
				fail('unavailable');
			}
		} else
			void listen(signal, {
				profile,
				ready: () => {
					mode = 'listening';
				},
				level: (v) => (level = v),
				partial,
				finish: attempt.accept,
				fail
			});
	}
	onMount(() => {
		try {
			const stored = localStorage.getItem('qrz.theme');
			if (stored === 'light' || stored === 'dark') setTheme(stored);
		} catch {
			/* Follow the system theme. */
		}
		try {
			profile = parseProfile(localStorage.getItem(profileKey)) ?? defaults;
		} catch {
			profile = defaults;
		}

		try {
			entries = recent(JSON.parse(localStorage.getItem('qrz.recent') ?? '[]'), Date.now());
			save('qrz.recent', JSON.stringify(entries));
		} catch {
			/* Private browsing or damaged data must not block lookup. */
		}
		let paused = document.hidden;
		if (!paused) begin();
		const pause = () => {
			paused = true;
			stop();
		};
		const visibility = () => {
			if (document.hidden) return pause();
			if (!paused) return;
			paused = false;
			if (['loading', 'listening', 'opening', 'checking'].includes(mode)) begin();
		};
		const restore = (event: PageTransitionEvent) => {
			if (event.persisted) visibility();
		};
		document.addEventListener('visibilitychange', visibility);
		window.addEventListener('pagehide', pause);
		window.addEventListener('pageshow', restore);
		return () => {
			stop();
			document.removeEventListener('visibilitychange', visibility);
			window.removeEventListener('pagehide', pause);
			window.removeEventListener('pageshow', restore);
		};
	});
</script>

<svelte:head>
	<title>Voice to QRZ</title>
	<link rel="icon" type="image/svg+xml" sizes="any" href="./favicon.svg" />
</svelte:head>
<div class="mx-auto max-w-6xl px-6 sm:px-12">
	<header class="flex items-center gap-3 border-b border-neutral-200 py-6 dark:border-neutral-800">
		<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
			<use href="./favicon.svg#radio" />
		</svg>
		<h1 class="text-xl font-semibold tracking-tight">Voice to QRZ</h1>
		<button
			class="relative z-10 ml-auto min-h-11 min-w-11 cursor-pointer text-2xl"
			aria-label={'Theme: ' + theme}
			title={'Theme: ' + theme}
			onclick={() => setTheme(theme === 'system' ? 'dark' : theme === 'dark' ? 'light' : 'system')}
		>
			{theme === 'system' ? '◐' : theme === 'dark' ? '☾' : '☼'}
		</button>
	</header>
	<main class="grid items-center gap-12 py-12 md:min-h-[70vh] md:grid-cols-[1.65fr_1fr] md:gap-20">
		<Lookup
			{mode}
			letters={profile.letters}
			{call}
			{open}
			{level}
			{fallback}
			{edit}
			last={entries[0]?.call ?? ''}
			retry={() => begin()}
			remote={() => begin(true)}
		/>
		<aside class="grid gap-4">
			<button
				class="relative z-10 flex min-h-11 cursor-pointer items-center justify-between gap-2 text-base font-semibold"
				onclick={showSettings}
				aria-haspopup="dialog"
				disabled={mode === 'checking'}
			>
				QRZ check
				<span class="font-normal underline underline-offset-4">
					{connection
						? connection.limited
							? 'Limited'
							: 'Connected'
						: expired
							? 'Reconnect'
							: 'Off'}
				</span>
			</button>
			<History {entries} {open} />
		</aside>
		{#if settings}<QrzCheck {connection} finish={finishSettings} />{/if}
	</main>
</div>
