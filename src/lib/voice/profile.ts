export type Profile = { letters: boolean; threshold: number };
export type Sample = {
	expected: string;
	radio: string | null;
	letters: string | null;
	peak: number;
	details?: ReturnType<typeof import('./tune').assess>['details'];
};
export const defaults: Profile = { letters: true, threshold: 0.012 };
export function fit(rows: Sample[]): Profile {
	const peaks = rows.map((r) => r.peak).sort((a, b) => a - b);
	const median = peaks[Math.floor(peaks.length / 2)];
	const correct = (key: 'radio' | 'letters') =>
		rows.filter((row) => row.expected === row[key]).length;
	return {
		letters: correct('letters') > correct('radio'),
		threshold: Math.max(0.004, Math.min(0.012, median / 5))
	};
}
export const profileKey = 'qrz.voice.v1';
export const training = ['W1AW', 'K5DEF', 'VE3ABC', 'N0XYZ'];
export const checks = ['G4ABC', 'K2XYZ', 'W3DEF', 'N7AB'];
export function score(profile: Profile, rows: Sample[]) {
	return rows.filter((row) => row.expected === (profile.letters ? row.letters : row.radio)).length;
}
export function canSave(profile: Profile, rows: Sample[]) {
	return (
		rows.length === checks.length &&
		score(profile, rows) >= Math.max(3, rows.filter((row) => row.radio === row.expected).length)
	);
}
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
