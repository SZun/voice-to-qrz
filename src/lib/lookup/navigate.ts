import { validate } from '../callsign/validate';
export function profileUrl(raw: string): string | null {
	const call = validate(raw);
	return call ? 'https://www.qrz.com/db/' + call : null;
}
