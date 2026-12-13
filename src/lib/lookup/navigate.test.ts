import { it, expect, vi } from 'vitest';
import { navigate } from './navigate';
it('only falls back on immediate failures', () => {
	const assign = vi.fn(),
		tab = vi.fn(() => false);
	expect(navigate('invalid', assign, tab)).toBeNull();
	expect(assign).not.toHaveBeenCalled();
	expect(navigate('K5DEF', assign, tab)).toBeNull();
	expect(tab).not.toHaveBeenCalled();
	assign.mockImplementation(() => {
		throw Error();
	});
	expect(navigate('K5DEF', assign, tab)).toBe('https://www.qrz.com/db/K5DEF');
	expect(navigate('K5DEF', assign, () => true)).toBeNull();
	expect(
		navigate('K5DEF', assign, () => {
			throw Error();
		})
	).toBe('https://www.qrz.com/db/K5DEF');
});
