import { it, expect } from 'vitest';
import { decide } from './decision';
const good = { call: 'W1AW', final: true, conflict: false };
it('opens one validated final call and rejects invalid input', () => {
	expect(decide(good)).toBe('open');
	expect(decide({ ...good, final: false })).toBe('wait');
	expect(decide({ ...good, call: null })).toBe('retry');
	expect(decide({ ...good, conflict: true })).toBe('retry');
	expect(decide({ ...good, call: 'K4' })).toBe('retry');
	expect(decide({ ...good, call: 'W1AW K2XYZ' })).toBe('retry');
	expect(decide({ ...good, alternative: 'w1aw' })).toBe('open');
	expect(decide({ ...good, alternative: 'K2' })).toBe('open');
	expect(decide({ ...good, alternative: 'K2XYZ' })).toBe('review');
});
