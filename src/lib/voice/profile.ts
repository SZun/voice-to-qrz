export type Profile = { letters: boolean; threshold: number };
export const defaults: Profile = { letters: true, threshold: 0.012 };
export const profileKey = 'qrz.voice.v1';
export function parseProfile(raw: string | null): Profile | null {
	try {
		const p = JSON.parse(raw ?? 'null') as Partial<Profile> | null;
		if (
			p &&
			typeof p.letters === 'boolean' &&
			typeof p.threshold === 'number' &&
			p.threshold >= 0.004 &&
			p.threshold <= 0.012
		)
			return { letters: p.letters, threshold: p.threshold };
	} catch {
		/* Keep default recognition if preferences were damaged. */
	}
	return null;
}
