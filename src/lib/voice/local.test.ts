import { it, expect } from 'vitest';
import type { Model } from 'vosk-browser';
import { combine, decoder, readingConfidence } from './local';
import { decide } from '../lookup/decision';
const standard = { text: 'whiskey one alpha whiskey', confidence: 0.99 };
it('opens a single radio call and rejects competing or missing calls', () => {
	expect(decide(combine(standard, standard))).toBe('open');
	expect(decide(combine(standard, { ...standard, confidence: 0 }))).toBe('open');
	expect(decide(combine(standard, { text: 'kilo five delta', confidence: 1 }))).toBe('retry');
	expect(decide(combine(standard, { text: '[unk]', confidence: 1 }))).toBe('open');
	expect(decide(combine({ text: '', confidence: 0 }, { text: '', confidence: 0 }))).toBe('retry');
});
it('opens matching radio calls even when the exact words differ', () => {
	expect(decide(combine({ ...standard, confidence: 0.62 }, standard))).toBe('open');
	expect(
		decide(combine({ ...standard, confidence: 0.62, text: 'whiskey one alpha westgate' }, standard))
	).toBe('open');
});
it('treats empty and malformed word evidence as uncertain', () => {
	expect(readingConfidence([])).toBe(0);
	expect(readingConfidence([{ conf: 1.1 }])).toBe(0);
	expect(readingConfidence([{ conf: 1 }, { conf: 0.78 }])).toBe(0.78);
});
it('never offers a partial result after correction or two stations', () => {
	for (const text of [
		'whiskey one alpha whiskey correction',
		'W1AW calling K5DEF',
		'whiskey one alpha whiskey slash mobile'
	]) {
		expect(decide(combine({ text, confidence: 1 }, standard))).toBe('retry');
	}
});
it('offers the clear phonetic reading for review when free dictation is weak', () => {
	const result = combine(
		{ text: 'the five alpha bravo charlie', confidence: 0.61 },
		{ text: 'kilo five alpha bravo charlie', confidence: 1 }
	);
	expect(decide(result)).toBe('review');
	expect(result.call).toBe('K5ABC');
});
it('discards conflicting noisy readings', () => {
	const result = combine(
		{ text: 'whiskey one alpha westgate wrong', confidence: 0.31 },
		{ text: 'whiskey one alpha whiskey bravo', confidence: 0.76 }
	);
	expect(decide(result)).toBe('retry');
});

it('loads a separate vocabulary for individually spoken letters', () => {
	let words: string[] = [];
	const model = {
		KaldiRecognizer: class {
			constructor(rate: number, grammar: string) {
				words = JSON.parse(grammar) as string[];
			}
			setWords() {}
			on() {}
		}
	};
	decoder(model as unknown as Model, 'letters', () => {});
	expect(words).toContain('b');
	expect(words).toContain('zero');
	expect(words).toEqual(
		expect.arrayContaining(['and', 'correction', 'calling', 'slash', 'start', 'over', '[unk]'])
	);
	expect(words).not.toContain('bravo');
});
