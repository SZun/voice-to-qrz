import { validate } from '../callsign/validate';
export type Entry = { call: string; at: number };
export function recent(rows: unknown, now: number): Entry[] {
	const newest = new Map<string, number>();
	if (Array.isArray(rows))
		for (const row of rows as Partial<Entry>[]) {
			if (!row || typeof row.call !== 'string' || typeof row.at !== 'number') continue;
			const { call, at } = row;
			if (
				validate(call) === call &&
				at > now - 90 * 86400000 &&
				at <= now &&
				at > (newest.get(call) ?? -Infinity)
			)
				newest.set(call, at);
		}
	return Array.from(newest, ([call, at]) => ({ call, at })).sort((a, b) => b.at - a.at);
}
