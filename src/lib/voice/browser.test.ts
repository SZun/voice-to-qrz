import { expect, it, vi } from 'vitest';
import { browserEvidence, browserListen } from './browser';
it('does not trust a browser guess without stable high confidence', () => {
	expect(browserEvidence('K5DEF', 0, 'K5DEF').reliable).toBe(false);
	expect(browserEvidence('K5DEF', 0.99, 'K5DE').stable).toBe(false);
	expect(browserEvidence('K5DEF', 0.99, 'K5DEF')).toMatchObject({
		stable: true,
		reliable: true,
		call: 'K5DEF'
	});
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
