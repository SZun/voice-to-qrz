import { expect, it } from 'vitest';
import { profileUrl } from '../lookup/navigate';

it('opens only the canonical QRZ profile for a trimmed call', () => {
	expect(profileUrl(' w1aw ')).toBe('https://www.qrz.com/db/W1AW');
});
it.each(['3DA0ABC', '9A1ABC', 'K12AB', 'VE3NEA', 'W1A', '4U1UN'])('supports %s', (call) => {
	expect(profileUrl(call)).toBe('https://www.qrz.com/db/' + call);
});
it.each([
	'',
	'   ',
	'W1AW/P',
	'W1AW?x',
	'W1AW K5ABC',
	'K5',
	'123',
	'1ABC',
	'W1Aß',
	'W1Å',
	'ABC',
	'W1AW#',
	'W1A2B',
	'K5ABC\nK1XYZ'
])('rejects %j', (call) => {
	expect(profileUrl(call)).toBeNull();
});
