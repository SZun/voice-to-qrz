import { combine, type Reading } from './local';
import { decide, type Evidence } from '../lookup/decision';
function usable(e: Evidence) {
	return decide(e) === 'retry' ? null : e.call;
}
export function assess(
	english: Reading,
	phonetic: Reading,
	spelled: Reading,
	preferLetters: boolean
) {
	const radio = combine(english, phonetic);
	const letters = combine(english, spelled);
	return {
		radio: usable(radio),
		letters: usable(letters),
		result: preferLetters ? letters : radio
	};
}
