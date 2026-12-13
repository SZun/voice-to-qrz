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

it.each([
	['and seventy be', 'n seven a b', 'N7AB'],
	['and zero x y z', 'n zero x y z', 'N0XYZ'],
	['then seven a be', 'n seven a b', 'N7AB'],
	['double three d e f', 'w three d e f', 'W3DEF'],
	['she for a b c', 'g four a b c', 'G4ABC']
])('offers a spelled initial for review when dictation hears %s', (text, spelling, call) => {
	const a = assess({ text, confidence: 1 }, nothing, { text: spelling, confidence: 0.72 }, true);
	expect(a.letters).toBe(call);
	expect(decide(a.result)).toBe('review');
});
it.each([
	'and seven a b and k two c',
	'and seven a b correction',
	'k one a and n seven a b',
	'and seven a b slash mobile',
	't seven a b'
])('keeps the retry safeguard for %s', (text) => {
	const a = assess({ text, confidence: 1 }, nothing, { text: 'n seven a b', confidence: 1 }, true);
	expect(decide(a.result)).toBe('retry');
});
it('rejects unrelated speech starting with and', () => {
	const n = { text: 'n seven a b', confidence: 1 };
	for (const text of ['and seven x y', 'and goodbye', 'and zero a b', 'and k two a b']) {
		expect(assess({ text, confidence: 1 }, nothing, n, true).letters).toBeNull();
	}
});
it('explains a rejected spelling without returning the words spoken', () => {
	const result = assess(
		{ text: 'd three d e f', confidence: 1 },
		nothing,
		{ text: 'w three d e f', confidence: 1 },
		true
	);
	expect(result.details).toEqual({ english: 'D3DEF', spelled: 'W3DEF', action: 'retry' });
});
