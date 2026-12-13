import { it, expect } from 'vitest';
import { decide } from './decision';
const good = { call: 'W1AW', final: true, stable: true, reliable: true, conflict: false };
it('opens only a clear final result', () => {
	expect(decide(good)).toBe('open');
	expect(decide({ ...good, final: false })).toBe('wait');
	expect(decide({ ...good, call: null })).toBe('retry');
	expect(decide({ ...good, conflict: true })).toBe('retry');
	expect(decide({ ...good, reliable: false })).toBe('review');
	expect(decide({ ...good, stable: false })).toBe('review');
});
