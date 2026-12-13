import type { Evidence } from '../lookup/decision';
export function createAttempt(stop: () => void, deliver: (e: Evidence) => void) {
	let active = true;
	function cancel() {
		if (active) {
			active = false;
			stop();
		}
	}
	return {
		cancel,
		accept(this: void, e: Evidence) {
			if (!active || !e.final) return;
			cancel();
			deliver(e);
		}
	};
}
