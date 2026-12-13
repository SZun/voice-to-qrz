import { it, expect, vi } from 'vitest';
import { createAttempt } from './session';
it('stops before handing off one final result and ignores stale callbacks', () => {
	const calls: string[] = [];
	const stop = vi.fn(() => calls.push('stop'));
	const e = { call: 'W1AW', final: true, reliable: true, stable: true, conflict: false };
	const next = () => createAttempt(stop, () => calls.push('result'));
	const old = next();
	old.cancel();
	old.accept(e);
	expect(calls).toEqual(['stop']);
	const live = next();
	live.accept({ ...e, final: false });
	expect(calls).toHaveLength(1);
	live.accept(e);
	live.accept(e);
	live.cancel();
	expect(calls).toEqual(['stop', 'stop', 'result']);
});
