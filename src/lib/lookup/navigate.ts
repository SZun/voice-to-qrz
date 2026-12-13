import { validate } from '../callsign/validate';
export function profileUrl(raw: string): string | null {
	const call = validate(raw);
	return call ? 'https://www.qrz.com/db/' + call : null;
}
export function navigate(
	call: string,
	assign: (url: string) => void,
	tab: (url: string) => boolean
) {
	const url = profileUrl(call);
	if (!url) return null;
	try {
		assign(url);
		return null;
	} catch {
		try {
			return tab(url) ? null : url;
		} catch {
			return url;
		}
	}
}
