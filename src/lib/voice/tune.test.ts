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
	expect(decide(a.result)).toBe('open');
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
])('opens the spelled call even when dictation hears %s', (text, spelling, call) => {
	const a = assess({ text, confidence: 1 }, nothing, { text: spelling, confidence: 0.72 }, true);
	expect(a.letters).toBe(call);
	expect(decide(a.result)).toBe('open');
	expect(a.details.action).toBe('open');
});
it.each([
	'n seven a b and k two c',
	'n seven a b correction',
	'double three d e f',
	'start three a',
	'over one x',
	'k one a and n seven a b',
	'n seven a b slash mobile',
	'n seven a b calling k one a',
	'n seven [unk] b',
	'n seven a b start over',
	'n seven a b k two c',
	''
])('rejects ambiguous or incomplete letter input %s even with clear dictation', (text) => {
	const a = assess(clear, nothing, { text, confidence: 1 }, true);
	expect(decide(a.result)).toBe('retry');
	expect(a.letters).toBeNull();
});
it.each(['and seven x y', 'and goodbye', 'and zero a b', 'and k two a b', 't seven a b', ''])(
	'ignores unrelated dictation %s for spelled lookups',
	(text) => {
		const a = assess(
			{ text, confidence: 1 },
			nothing,
			{ text: 'n seven a b', confidence: 1 },
			true
		);
		expect(a.letters).toBe('N7AB');
		expect(decide(a.result)).toBe('open');
	}
);
it('reports the letter decision independently of radio mode and dictation', () => {
	const a = assess(
		{ text: 'd three d e f', confidence: 1 },
		nothing,
		{ text: 'w three d e f', confidence: 1 },
		false
	);
	expect(a.details).toEqual({ english: 'D3DEF', spelled: 'W3DEF', action: 'open' });
	expect(a.letters).toBe('W3DEF');
});
it.each([0, 0.94, NaN, 1.1])(
	'opens a valid call regardless of the confidence metadata %s',
	(confidence) => {
		const a = assess(letters, nothing, { ...letters, confidence }, true);
		expect(decide(a.result)).toBe('open');
		expect(a.details.action).toBe('open');
	}
);

it.each(['w three d f', 'k five d', 'v e three b m', 'n nine g h'])(
	'opens a valid short suffix exactly as heard in %s',
	(text) => {
		const a = assess(nothing, nothing, { text, confidence: 1 }, true);
		expect(decide(a.result)).toBe('open');
		expect(a.details.action).toBe('open');
	}
);
it.each(['w three d e f', 'g four a b c', 'n seven a b', 'k two x y z', 'k one a'])(
	'opens a clear spelled call %s',
	(text) => {
		expect(decide(assess(nothing, nothing, { text, confidence: 0.95 }, true).result)).toBe('open');
	}
);

it('keeps an incomplete spelling available for editing without opening it', () => {
	const a = assess(nothing, nothing, { text: 'k four', confidence: 1 }, true);
	expect(decide(a.result)).toBe('retry');
	expect(a.result.call).toBeNull();
	expect(a.result.draft).toBe('K4');
	expect(
		assess(nothing, nothing, { text: 'k four [unk]', confidence: 1 }, true).result.draft
	).toBeUndefined();
});
