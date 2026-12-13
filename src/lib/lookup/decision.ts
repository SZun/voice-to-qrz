export type Evidence = {
	call: string | null;
	draft?: string;
	final: boolean;
	stable: boolean;
	reliable: boolean;
	conflict: boolean;
};
export function decide(e: Evidence) {
	if (!e.final) return 'wait';
	if (!e.call || e.conflict) return 'retry';
	return e.stable && e.reliable ? 'open' : 'review';
}
