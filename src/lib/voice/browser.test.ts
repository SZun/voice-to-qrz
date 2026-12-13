import { expect, it, vi } from 'vitest';
import { browserEvidence, browserListen } from './browser';
import { decide } from '../lookup/decision';
it('waits for a final browser result even if an interim transcript looks complete', () => {
	expect(decide(browserEvidence('K5DEF', false))).toBe('wait');
	expect(decide(browserEvidence('K5DE', false))).toBe('wait');
	expect(decide(browserEvidence('K5DEF', true))).toBe('open');
	expect(decide(browserEvidence('K5', true))).toBe('retry');
});

it('ends a browser session without restarting after no speech', () => {
	vi.useFakeTimers();
	try {
		const start = vi.fn();
		class Speech {
			lang = '';
			interimResults = false;
			onresult = vi.fn();
			onerror = vi.fn();
			onend = vi.fn();
			start() {
				start();
				this.onerror({ error: 'no-speech' });
				this.onend();
			}
			abort() {}
		}
		const finish = vi.fn();
		const stop = browserListen(Speech, vi.fn(), finish, vi.fn());
		vi.advanceTimersByTime(2000);
		expect(start).toHaveBeenCalledOnce();
		expect(finish).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ call: null, final: true })
		);
		stop();
	} finally {
		vi.useRealTimers();
	}
});
