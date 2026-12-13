<script lang="ts">
	import { onMount } from 'svelte';
	import VoiceTest from '../lib/ui/VoiceTest.svelte';
	import { defaults, profileKey, parseProfile } from '../lib/voice/profile';
	import type { Mode } from '../lib/ui/mode';
	import Lookup from '../lib/ui/Lookup.svelte';
	import History from '../lib/ui/History.svelte';
	import { navigate } from '../lib/lookup/navigate';
	import { decide } from '../lib/lookup/decision';
	import { recent, type Entry } from '../lib/lookup/history';
	import { listen } from '../lib/voice/listen';
	import { createAttempt } from '../lib/voice/session';
	import { browserListen, browserEngine } from '../lib/voice/browser';

	let testMode = $state(false);
	let profile = defaults;
	function changeView() {
		stop();
		const url = new URL(location.href);
		if (testMode) url.searchParams.delete('voice-test');
		else url.searchParams.set('voice-test', '1');
		location.assign(url);
	}
	let mode = $state<Mode>('loading'),
		call = $state(''),
		level = $state(0);
	let entries = $state<Entry[]>([]),
		fallback = $state(false),
		theme = $state('system');
	let cancel = () => {};
	let retryTimer: ReturnType<typeof setTimeout>;
	function stop() {
		clearTimeout(retryTimer);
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
	function open(value: string) {
		stop();
		call = value;
		if (!navigator.onLine) {
			mode = 'offline';
			return;
		}
		mode = 'opening';
		const at = Date.now();
		entries = recent([{ call, at }, ...entries], at);
		save('qrz.recent', JSON.stringify(entries));
		const link =
			navigate(
				call,
				(url) => location.assign(url),
				(url) => {
					const win = window.open('about:blank', '_blank');
					if (!win) return false;
					win.opener = null;
					win.location.replace(url);
					return true;
				}
			) ?? '';
		if (link) mode = 'blocked';
	}
	function begin(useBrowser = false) {
		stop();
		if (document.hidden) return;
		call = '';
		mode = 'loading';
		const controller = new AbortController();
		const { signal } = controller;
		const attempt = createAttempt(
			() => controller.abort(),
			(e) => {
				call = e.call ?? '';
				const decision = decide(e);
				if (decision === 'open') open(call);
				else if (decision === 'review') mode = 'review';
				else {
					mode = 'retry';
					retryTimer = setTimeout(() => begin(), 3500);
				}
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
		testMode = new URL(location.href).searchParams.get('voice-test') === '1';
		try {
			const stored = localStorage.getItem('qrz.theme');
			if (stored === 'light' || stored === 'dark') setTheme(stored);
		} catch {
			/* Follow the system theme. */
		}
		if (testMode) return;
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
		begin();
		const visibility = () => {
			if (document.hidden) stop();
			else if (['loading', 'listening', 'opening', 'retry'].includes(mode)) begin();
		};
		const restore = (event: PageTransitionEvent) => {
			if (event.persisted) visibility();
		};
		document.addEventListener('visibilitychange', visibility);
		window.addEventListener('pagehide', stop);
		window.addEventListener('pageshow', restore);
		return () => {
			stop();
			document.removeEventListener('visibilitychange', visibility);
			window.removeEventListener('pagehide', stop);
			window.removeEventListener('pageshow', restore);
		};
	});
</script>

<svelte:head><title>Voice to QRZ</title></svelte:head>
<div class="mx-auto max-w-6xl px-6 sm:px-12">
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
		<button
			class="relative z-10 ml-auto min-h-11 cursor-pointer text-base font-medium underline underline-offset-4"
			onclick={changeView}
		>
			{testMode ? 'Back to lookup' : 'Voice test'}
		</button>
		<button
			class="relative z-10 min-h-11 min-w-11 cursor-pointer text-2xl"
			aria-label={'Theme: ' + theme}
			title={'Theme: ' + theme}
			onclick={() => setTheme(theme === 'system' ? 'dark' : theme === 'dark' ? 'light' : 'system')}
		>
			{theme === 'system' ? '◐' : theme === 'dark' ? '☾' : '☼'}
		</button>
	</header>
	{#if testMode}<main><VoiceTest /></main>{:else}<main
			class="grid items-center gap-12 py-12 md:min-h-[70vh] md:grid-cols-[1.65fr_1fr] md:gap-20"
		>
			<Lookup
				{mode}
				{call}
				{open}
				{level}
				{fallback}
				{edit}
				last={entries[0]?.call ?? ''}
				retry={() => begin()}
				remote={() => begin(true)}
			/>
			<History {entries} {open} />
		</main>{/if}
</div>
