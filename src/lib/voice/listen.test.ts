import { it, vi, expect } from 'vitest';
import { listen } from './listen';
it('releases a microphone granted after the user canceled', async () => {
	const stop = vi.fn();
	vi.stubGlobal('navigator', {
		mediaDevices: { getUserMedia: () => Promise.resolve({ getTracks: () => [{ stop }] }) }
	});
	const abort = new AbortController();
	const started = listen(abort.signal, {
		ready: vi.fn(),
		partial: vi.fn(),
		finish: vi.fn(),
		fail: vi.fn(),
		level: vi.fn()
	});
	abort.abort();
	await started;
	vi.unstubAllGlobals();
	expect(stop).toHaveBeenCalledOnce();
});

it('runs just the letter recognizer for a saved spelling profile', async () => {
	const grammars: (string | undefined)[] = [];
	const model = {
		KaldiRecognizer: class {
			constructor(_rate: number, grammar?: string) {
				grammars.push(grammar);
			}
			setWords() {}
			on() {}
			remove() {}
		}
	};
	const local = await import('./local');
	const load = vi
		.spyOn(local, 'getModel')
		.mockResolvedValue(model as unknown as import('vosk-browser').Model);
	const controller = new AbortController();
	const ready = vi.fn();
	const stream = { getAudioTracks: () => [{}], getTracks: () => [] };
	vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => Promise.resolve(stream) } });
	vi.stubGlobal(
		'AudioContext',
		class {
			audioWorklet = { addModule: vi.fn() };
			createMediaStreamSource() {
				return { connect: () => ({ connect: vi.fn() }), disconnect: vi.fn() };
			}
			close() {}
		}
	);
	vi.stubGlobal(
		'AudioWorkletNode',
		class {
			port = { close: vi.fn() };
			disconnect() {}
		}
	);
	try {
		await listen(controller.signal, {
			profile: { threshold: 0.012, letters: true },
			ready,
			partial: vi.fn(),
			level: vi.fn(),
			finish: vi.fn(),
			fail: vi.fn()
		});
		expect(ready).toHaveBeenCalledOnce();
		expect(grammars).toEqual([expect.stringContaining('"w"')]);
	} finally {
		controller.abort();
		load.mockRestore();
		vi.unstubAllGlobals();
	}
});
