import { expect, it } from 'vitest';
import { combine, spelledEvidence } from './local';
import { decide } from '../lookup/decision';
it('rejects competing radio calls', () => {
	expect(
		decide(
			combine(
				{ text: 'golf four alpha bravo charlie', confidence: 1 },
				{ text: 'kilo one delta', confidence: 1 }
			)
		)
	).toBe('retry');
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
])('rejects ambiguous or incomplete letter input %s', (text) => {
	expect(decide(spelledEvidence({ text, confidence: 1 }))).toBe('retry');
});
it.each([0, 0.94, NaN, 1.1])('opens a valid call regardless of confidence %s', (confidence) => {
	expect(decide(spelledEvidence({ text: 'g four a b c', confidence }))).toBe('open');
});
it.each([
	['n seven a b', 'N7AB'],
	['n zero x y z', 'N0XYZ'],
	['w three d e f', 'W3DEF'],
	['g four a b c', 'G4ABC'],
	['k two x y z', 'K2XYZ'],
	['k one a', 'K1A'],
	['w three d f', 'W3DF'],
	['k five d', 'K5D'],
	['v e three b m', 'VE3BM'],
	['n nine g h', 'N9GH']
])('opens %s exactly as heard', (text, call) => {
	const result = spelledEvidence({ text, confidence: 0.72 });
	expect(result.call).toBe(call);
	expect(decide(result)).toBe('open');
});
it('keeps an incomplete spelling for editing', () => {
	const result = spelledEvidence({ text: 'k four', confidence: 1 });
	expect(decide(result)).toBe('retry');
	expect(result.call).toBeNull();
	expect(result.draft).toBe('K4');
	expect(spelledEvidence({ text: 'k four [unk]', confidence: 1 }).draft).toBeUndefined();
});
