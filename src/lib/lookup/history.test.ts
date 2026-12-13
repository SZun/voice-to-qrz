import { it, expect } from 'vitest';
import { recent } from './history';
it('keeps valid latest distinct calls for less than 90 days only', () => {
	const now = 90 * 86400000;
	expect(
		recent(
			[
				{ call: 'W1AW', at: 2 },
				{ call: 'K5ABC', at: 0 },
				null,
				{ call: 'W1AW', at: 3 },
				{ call: 'K5DEF', at: 1 },
				{ call: 'bad', at: 3 }
			],
			now
		)
	).toEqual([
		{ call: 'W1AW', at: 3 },
		{ call: 'K5DEF', at: 1 }
	]);
	expect(recent('oops', now)).toEqual([]);
});
