import type { Model } from 'vosk-browser';
import { interpret, requestsRepeat } from '../callsign/interpret';
import type { Evidence } from '../lookup/decision';

export type Reading = { text: string; confidence: number };
export function combine(english: Reading, phonetic: Reading): Evidence {
	const a = interpret(english.text),
		b = interpret(phonetic.text);
	// A clear phonetic reading can rescue weak dictation, but disagreement
	// still prevents hands-free navigation.
	const preferPhonetic = !!b && phonetic.confidence >= 0.95 && english.confidence < 0.8;
	return {
		final: true,
		call: preferPhonetic ? b : (a ?? b),
		stable: a === b,
		reliable:
			phonetic.confidence >= 0.9 &&
			english.confidence >= (english.text === phonetic.text ? 0.6 : 0.9),
		conflict: requestsRepeat(english.text) || (!!a && !!b && a !== b && !preferPhonetic)
	};
}

const grammar = JSON.stringify(
	'alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey x ray yankee zulu zero one two three four five six seven eight nine look up find the call sign is please [unk]'.split(
		' '
	)
);
const alphabet = JSON.stringify(
	'a b c d e f g h i j k l m n o p q r s t u v w x y z double you oh zero one two three four five six seven eight nine [unk]'.split(
		' '
	)
);
let loading: Promise<Model> | undefined;
async function load() {
	const { Model } = await import('vosk-browser');
	const model = new Model(new URL('./model-en-0.15.tar.gz', location.href).href, -1);
	return new Promise<Model>((resolve, reject) => {
		const fail = () => {
			clearTimeout(timer);
			model.terminate();
			reject(new Error('Local model unavailable'));
		};
		const timer = setTimeout(fail, 90000);
		model.on('load', (m) => {
			clearTimeout(timer);
			if (m.event === 'load' && m.result) resolve(model);
			else fail();
		});
		model.on('error', () => {
			if (!model.ready) fail();
		});
	});
}
export function getModel() {
	loading ??= load().catch((error: unknown) => {
		loading = undefined;
		throw error;
	});
	return loading;
}

export function decoder(
	model: Model,
	restricted: boolean | 'letters',
	partial: (text: string) => void
) {
	const rec = new model.KaldiRecognizer(
		16000,
		restricted === 'letters' ? alphabet : restricted ? grammar : undefined
	);
	rec.setWords(true);
	let text = '',
		confidence = 1;
	let done: ((reading: Reading) => void) | undefined;
	let timer: ReturnType<typeof setTimeout>;
	rec.on('partialresult', (m) => {
		if (m.event === 'partialresult') partial((text + ' ' + m.result.partial).trim());
	});
	rec.on('result', (m) => {
		if (m.event !== 'result') return;
		if (m.result.text) {
			text = (text + ' ' + m.result.text).trim();
			confidence = Math.min(confidence, readingConfidence(m.result.result));
		}
		if (done) {
			clearTimeout(timer);
			done({ text, confidence });
		}
	});
	return {
		feed(samples: Float32Array) {
			if (samples.length) rec.acceptWaveformFloat(samples, 16000);
		},
		finish() {
			return new Promise<Reading>((resolve, reject) => {
				done = resolve;
				timer = setTimeout(() => reject(new Error('Decoder unavailable')), 5000);
				rec.retrieveFinalResult();
			});
		},
		stop() {
			clearTimeout(timer);
			rec.remove();
		}
	};
}

export function readingConfidence(words?: { conf: number }[]) {
	if (!words?.length || words.some(({ conf }) => !(conf >= 0 && conf <= 1))) return 0;
	return Math.min(...words.map((w) => w.conf));
}

const initialSounds = new Map([
	['and', 'N'],
	['then', 'N'],
	['double', 'W'],
	['she', 'G'],
	['hey', 'K']
]);

// Dictation can turn an isolated letter into an ordinary English word.
// Only the independent letter recognizer can supply a candidate here.
export function combineLetters(english: Reading, spelled: Reading): Evidence {
	const evidence = combine(english, spelled);
	const [first, ...rest] = english.text.trim().toLowerCase().split(/\s+/);
	const call = interpret(spelled.text);
	if (!call || !rest.length || requestsRepeat(rest.join(' '))) return evidence;
	const initial = initialSounds.get(first);
	if (!initial || initial !== call[0]) return evidence;
	const corrected = interpret([initial, ...rest].join(' '));
	// "N seven A B" can become "and seventy be". Only allow the merged vowel when the other letters agree.
	const mergedVowel = first === 'and' && corrected?.replace(/^N([2-9])0/, 'N$1A') === call;
	if (corrected !== call && !mergedVowel) return evidence;
	return { call, final: true, stable: false, reliable: false, conflict: false };
}
