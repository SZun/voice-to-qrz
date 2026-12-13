<script lang="ts">
	import { onMount } from 'svelte';
	import { connect, type Connection } from '../lookup/qrz';
	let {
		connection,
		finish
	}: { connection: Connection | null; finish: (value: Connection | null) => void } = $props();
	let dialog: HTMLDialogElement;
	let username = $state('');
	let password = $state('');
	let busy = $state(false);
	let error = $state(false);
	const controller = new AbortController();
	onMount(() => {
		dialog.showModal();
		return () => {
			controller.abort();
			dialog.close();
		};
	});
	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		busy = true;
		error = false;
		try {
			const pending = connect(username.trim(), password, controller.signal);
			password = '';
			const session = await pending;
			if (!controller.signal.aborted) finish(session);
		} catch {
			error = true;
		} finally {
			busy = false;
		}
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="check-heading"
	oncancel={() => finish(connection)}
	class="m-auto w-[min(26rem,92vw)] rounded-2xl border border-neutral-300 bg-white p-6 text-neutral-950 backdrop:bg-black/55 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-50"
>
	<div class="grid gap-4">
		<h2 id="check-heading" class="text-2xl font-semibold tracking-tight">QRZ check</h2>
		{#if connection}
			<p>
				{connection.limited
					? 'QRZ reports limited access. Checks depend on what your account can read.'
					: 'Connected for this page session.'}
			</p>
			<p>Only a confirmed missing call stops a lookup. If the check fails, QRZ still opens.</p>
			<button class="primary" onclick={() => finish(null)}>Disconnect</button>
		{:else}
			<p>
				Check calls before opening QRZ. Free accounts have limited access. If QRZ can’t verify a
				call, the profile link still opens.
			</p>
			<form class="grid gap-4" method="post" onsubmit={submit}>
				<label>
					QRZ username<input
						required
						autocomplete="username"
						autocapitalize="none"
						spellcheck="false"
						bind:value={username}
					/>
				</label>
				<label>
					QRZ password<input
						type="password"
						required
						autocomplete="current-password"
						bind:value={password}
					/>
				</label>
				<p class="text-sm text-neutral-600 dark:text-neutral-400">
					Your login goes directly to QRZ. This app keeps only a temporary session in memory until
					you disconnect or reload.
				</p>
				{#if error}<p role="alert" class="text-red-700 dark:text-red-400">
						Couldn’t connect. Check your QRZ login, account access and connection.
					</p>{/if}
				<button class="primary" disabled={busy || !username.trim() || !password} type="submit">
					{busy ? 'Connecting…' : 'Connect to QRZ'}
				</button>
			</form>
		{/if}
		<button onclick={() => finish(connection)}>{connection ? 'Done' : 'Cancel'}</button>
	</div>
</dialog>

<style>
	label {
		display: grid;
		gap: 4px;
		font-weight: 500;
	}
	input,
	button {
		border: 1px solid #888;
		border-radius: 10px;
		padding: 10px 12px;
		min-height: 46px;
		min-width: 0;
		font-size: 1rem;
	}
	button {
		cursor: pointer;
		font-weight: 600;
	}
	.primary {
		background: CanvasText;
		color: Canvas;
	}
	button:disabled {
		opacity: 0.55;
		cursor: default;
	}
</style>
