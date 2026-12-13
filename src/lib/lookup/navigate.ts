import { validate } from '../callsign/validate';
export function profileUrl(raw: string): string | null {
	const call = validate(raw);
	return call ? 'https://www.qrz.com/db/' + call : null;
}
type Tab = { opener: unknown; location: Pick<Location, 'replace'>; close: () => void };
export function navigate(call: string, launch: () => Tab | null, assign: (url: string) => void) {
	const url = profileUrl(call);
	if (!url) return null;
	try {
		const tab = launch();
		if (tab) {
			try {
				tab.opener = null;
				tab.location.replace(url);
				return null;
			} catch {
				tab.close();
			}
		}
	} catch {
		/* A popup policy can throw instead of returning null. */
	}
	try {
		assign(url);
		return null;
	} catch {
		return url;
	}
}
