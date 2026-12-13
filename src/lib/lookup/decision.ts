import { validate } from '../callsign/validate';

export type Evidence = {
	call: string | null;
	draft?: string;
	final: boolean;
	alternative?: string;
	conflict: boolean;
};

export function decide(e: Evidence) {
	if (!e.final) return 'wait';
	const call = validate(e.call ?? '');
	if (!call || e.conflict) return 'retry';
	const other = validate(e.alternative ?? '');
	return other && other !== call ? 'review' : 'open';
}
