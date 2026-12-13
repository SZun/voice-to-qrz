import { it, expect } from 'vitest';
import { defaults, fit, canSave, parseProfile, type Sample } from './profile';
const sample: Sample = { expected: 'W1AW', radio: null, letters: 'W1AW', peak: 0.025 };
it('learns the better vocabulary and a bounded quiet speech threshold', () => {
	expect(fit([sample, sample, sample, sample])).toEqual({ letters: true, threshold: 0.005 });
	expect(fit([{ ...sample, peak: 1, radio: 'W1AW' }])).toEqual({
		letters: false,
		threshold: 0.012
	});
	expect(fit([{ ...sample, peak: 0 }]).threshold).toBe(0.004);
});

it('rejects weak or worse held-out scores and corrupt preferences', () => {
	const p = { letters: true, threshold: 0.006 };
	const wrong = { ...sample, letters: 'K5ABC' };
	expect(canSave(p, [sample, sample, sample, wrong])).toBe(true);
	expect(canSave(p, [sample, sample, wrong, wrong])).toBe(false);
	expect(canSave(p, [sample])).toBe(false);
	expect(
		canSave(
			p,
			[sample, sample, sample, wrong].map((r) => ({ ...r, radio: r.expected }))
		)
	).toBe(false);
	expect(parseProfile('oops')).toBeNull();
	expect(parseProfile('{"threshold":0,"letters":true}')).toBeNull();
	expect(parseProfile(JSON.stringify(p))).toEqual(p);
});

it('starts in spelling mode on devices without saved settings', () => {
	expect(defaults.letters).toBe(true);
	expect(parseProfile('{"letters":false,"threshold":0.012}')?.letters).toBe(false);
});
