import { it, expect } from 'vitest';
import { interpret, previewCall } from './interpret';
it('isolates an unconventional call in a request', () => {
	expect(interpret('Please look up Washington One Apple Banana Charlie')).toBe('W1ABC');
});
it.each([
	['Can you look up Whiskey One Alpha Bravo Charlie for me?', 'W1ABC'],
	['QRZ double U won bee sea why', 'W1BCY'],
	['find kilo twelve alpha bravo', 'K12AB'],
	['the call sign is nine alpha one x-ray', '9A1X'],
	['Victor Echo 3 A Boston C', 'VE3ABC'],
	['Kilo twenty three oh zero', null],
	['Kilo twenty three oh', 'K23O'],
	['whiskey zero oscar', 'W0O'],
	['K5DEF', 'K5DEF'],
	['kilo five delta echo fox trot', 'K5DEF'],
	['Kilo 5 A B C', 'K5ABC'],
	['Kilo five correction Delta', null],
	['start over K5DEF', null],
	['W1AW calling K5ABC', null],
	['K5DEF/P', null],
	['Kilo Five Alpha slash portable', null],
	['hey how are you', null],
	['', null],
	['look up W1AW please', 'W1AW'],
	['kilo five alpha and whiskey one alpha whiskey', null],
	['Kilo four you', 'K4U'],
	['kilo nine alpha bravo, correction, delta', null]
])('%s', (text, want) => expect(interpret(text)).toBe(want));
it('accepts a whole tens group', () => expect(interpret('kilo twenty alpha')).toBe('K20A'));
it('shows interim characters without treating them as complete', () => {
	expect(previewCall('whiskey')).toBe('W');
	expect(previewCall('whiskey one')).toBe('W1');
	expect(interpret('whiskey one')).toBeNull();
	expect(interpret('W1 AW')).toBe('W1AW');
	expect(interpret('W 1 ABC')).toBe('W1ABC');
});
