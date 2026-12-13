import { it, expect } from 'vitest';
import { defaults, parseProfile } from './profile';
it('preserves valid saved preferences and rejects damaged ones', () => {
	const p = { letters: true, threshold: 0.006 };
	expect(parseProfile('oops')).toBeNull();
	expect(parseProfile('{"threshold":0,"letters":true}')).toBeNull();
	expect(parseProfile(JSON.stringify(p))).toEqual(p);
});

it('starts in spelling mode on devices without saved settings', () => {
	expect(defaults.letters).toBe(true);
	expect(parseProfile('{"letters":false,"threshold":0.012}')?.letters).toBe(false);
});
