import { validate } from './validate';
const digits =
	'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
		' '
	);
const tens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const symbols = new Map([
	...digits.map((word, i) => [word, String(i)] as const),
	...Object.entries({
		oh: 'o',
		won: '1',
		too: '2',
		to: '2',
		tree: '3',
		for: '4',
		fower: '4',
		fife: '5',
		ate: '8',
		niner: '9',
		sea: 'c',
		see: 'c',
		why: 'y',
		you: 'u',
		are: 'r',
		eye: 'i',
		jay: 'j',
		queue: 'q',
		kay: 'k',
		ex: 'x',
		zed: 'z'
	})
]);
export function requestsRepeat(text: string) {
	return /\b(?:slash|correction|start over|calling|and)\b|\//i.test(text);
}
export function previewCall(text: string) {
	const phrase = text
		.toLowerCase()
		.trim()
		.replace(/[.,?!]/g, '')
		.replace(/\s+/g, ' ')
		.replace(/^(?:can you )?(?:please )?(?:look up |find |qrz |the call sign is )?/, '')
		.replace(/(?: for me| please)$/, '')
		.replace(/double (?:u|you)/g, 'w')
		.replace(/x[ -]ray/g, 'x')
		.replace(/fox trot/g, 'foxtrot');
	if (!/^[a-z0-9 ]+$/.test(phrase) || requestsRepeat(phrase)) return null;
	if (/^[a-z0-9]{1,3} ?[0-9]{1,3} [a-z]{2,4}$/.test(phrase) && /^[A-Z0-9 ]+$/.test(text.trim()))
		return phrase.replaceAll(' ', '').toUpperCase();
	const words = phrase.split(' ');
	const parts: string[] = [];
	for (let i = 0; i < words.length; i++) {
		const word = words[i];
		const ten = tens.indexOf(word);
		if (ten >= 0) {
			const next = digits.indexOf(words[i + 1]);
			const paired = next > 0 && next < 10;
			parts.push(String((ten + 2) * 10 + (paired ? next : 0)));
			if (paired) i++;
		} else parts.push(symbols.get(word) ?? (/\d/.test(word) ? word : word.charAt(0)));
	}
	return parts.join('').toUpperCase();
}
export function interpret(text: string) {
	return validate(previewCall(text) ?? '');
}
