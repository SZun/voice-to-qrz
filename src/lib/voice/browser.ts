import { interpret, previewCall } from '../callsign/interpret';
import type { Evidence } from '../lookup/decision';
export function browserEvidence(text: string, confidence: number, previous: string): Evidence {
	const call = interpret(text);
	return {
		call,
		final: true,
		reliable: confidence >= 0.95,
		stable: call === previous,
		conflict: false
	};
}
interface Engine {
	lang: string;
	interimResults: boolean;
	start(): void;
	abort(): void;
	onresult: (e: { results: SpeechRecognitionResultList }) => void;
	onerror: (e: { error: string }) => void;
	onend: () => void;
}
type Constructor = new () => Engine;
export function browserEngine() {
	const host = window as Window & {
		SpeechRecognition?: Constructor;
		webkitSpeechRecognition?: Constructor;
	};
	return host.SpeechRecognition ?? host.webkitSpeechRecognition;
}
export function browserListen(
	engine: Constructor,
	partial: (v: string) => void,
	accept: (e: Evidence) => void,
	fail: () => void
) {
	const rec = new engine();
	rec.lang = 'en-US';
	rec.interimResults = true;
	let last = '',
		ended = false,
		stopped = false;
	let timer: ReturnType<typeof setTimeout>;
	rec.onresult = (event) => {
		if (stopped) return;
		const result = event.results[0];
		const { transcript, confidence } = result[0];
		const e = browserEvidence(transcript, confidence, last);
		last = e.call ?? '';
		partial(previewCall(transcript) ?? '');
		clearTimeout(timer);
		ended = result.isFinal;
		if (ended) timer = setTimeout(() => accept(e), 1000);
	};
	function noResult() {
		if (ended || stopped) return;
		ended = true;
		accept(browserEvidence('', 0, ''));
	}
	rec.onerror = (event) => {
		if (stopped) return;
		if (event.error === 'no-speech') noResult();
		else {
			ended = true;
			fail();
		}
	};
	rec.onend = noResult;
	rec.start();
	return () => {
		stopped = true;
		clearTimeout(timer);
		rec.abort();
	};
}
