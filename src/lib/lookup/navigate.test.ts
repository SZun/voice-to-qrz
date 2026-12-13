import { it, expect, vi } from 'vitest';
import { navigate } from './navigate';
it('opens exactly one isolated tab and returns a link only if blocked', () => {
	const replace = vi.fn(),
		assign = vi.fn();
	const tab = { opener: {}, location: { replace }, close: vi.fn() };
	const launch = vi.fn(() => tab);
	expect(navigate('invalid', launch, assign)).toBeNull();
	expect(launch).not.toHaveBeenCalled();
	expect(navigate('K5DEF', launch, assign)).toBeNull();
	expect(launch).toHaveBeenCalledOnce();
	expect(assign).not.toHaveBeenCalled();
	expect(tab.opener).toBeNull();
	expect(replace).toHaveBeenCalledWith('https://www.qrz.com/db/K5DEF');
	expect(navigate('K5DEF', () => null, assign)).toBeNull();
	expect(assign).toHaveBeenCalledWith('https://www.qrz.com/db/K5DEF');
	expect(assign).toHaveBeenCalledOnce();
	assign.mockImplementation(() => {
		throw Error();
	});
	expect(
		navigate(
			'K5DEF',
			() => {
				throw Error();
			},
			assign
		)
	).toBe('https://www.qrz.com/db/K5DEF');
	replace.mockImplementation(() => {
		throw Error();
	});
	expect(navigate('K5DEF', launch, assign)).toBe('https://www.qrz.com/db/K5DEF');
	expect(tab.close).toHaveBeenCalledOnce();
});
