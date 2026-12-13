import { expect, it } from 'vitest';
import { assess } from './tune';
import { decide } from '../lookup/decision';
const clear = { text: 'golf four alpha bravo charlie', confidence: 1 };
const nothing = { text: '[unk]', confidence: 0 };
const letters = { text: 'g four a b c', confidence: 1 };
it('switches to letter decoding and retains independent radio comparisons during testing', () => {
	const a = assess(nothing, nothing, letters, true);
	expect(a.letters).toBe('G4ABC');
	expect(a.radio).toBeNull();
	expect(a.result.call).toBe('G4ABC');
	expect(decide(a.result)).toBe('review');
	expect(decide(assess(clear, clear, nothing, false).result)).toBe('open');
});
it('does not turn a competing reading into a successful test', () => {
	expect(assess(clear, { ...clear, text: 'kilo one delta' }, nothing, false).radio).toBeNull();
});
