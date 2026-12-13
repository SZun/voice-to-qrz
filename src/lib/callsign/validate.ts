// Plausibility only. QRZ decides whether the station has a profile.
const callSign = /^(?:[a-z]{1,2}|[0-9][a-z]{1,2})[0-9]{1,3}[a-z]{1,4}$/i;
export function validate(raw: string): string | null {
	const call = raw.trim();
	return callSign.test(call) ? call.toUpperCase() : null;
}
