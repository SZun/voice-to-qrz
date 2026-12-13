import { expect, it } from 'vitest';
import { browserEvidence } from './browser';
it('does not trust a browser guess without stable high confidence', () => {
	expect(browserEvidence('K5DEF', 0, 'K5DEF').reliable).toBe(false);
	expect(browserEvidence('K5DEF', 0.99, 'K5DE').stable).toBe(false);
	expect(browserEvidence('K5DEF', 0.99, 'K5DEF')).toMatchObject({
		stable: true,
		reliable: true,
		call: 'K5DEF'
	});
});
