import { interpret } from '../callsign/interpret';
import { combine, combineLetters, type Reading } from './local';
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
	const letters = combineLetters(english, spelled);
	return {
		radio: usable(radio),
		details: {
			english: interpret(english.text),
			spelled: interpret(spelled.text),
			action: decide(letters)
		},
		letters: usable(letters),
		result: preferLetters ? letters : radio
	};
}
