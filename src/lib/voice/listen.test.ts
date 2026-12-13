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
