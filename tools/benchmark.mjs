import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
const browser = await chromium.launch();
try {
	const page = await browser.newPage();
	page.on('pageerror', (e) => console.error(e.message));
	page.on('console', (msg) => {
		if (msg.type() === 'error') console.error(msg.text().slice(0, 200));
	});
	await page.goto('http://127.0.0.1:5173/voice-to-qrz/');
	for (const file of process.argv.slice(2)) {
		const result = await page.evaluate(async (wav) => {
			const { getModel, decoder, combine } = await import('/voice-to-qrz/src/lib/voice/local.ts');
			const ctx = new OfflineAudioContext(1, 1, 16000);
			const data = await ctx.decodeAudioData(
				Uint8Array.from(atob(wav), (c) => c.charCodeAt(0)).buffer
			);
			const model = await getModel();
			const pair = [decoder(model, false, () => {}), decoder(model, true, () => {})];
			try {
				const start = performance.now();
				for (const d of pair) d.feed(data.getChannelData(0));
				const [a, b] = await Promise.all(pair.map((d) => d.finish()));
				return { a, b, decision: combine(a, b), ms: Math.round(performance.now() - start) };
			} finally {
				pair.forEach((d) => d.stop());
			}
		}, readFileSync(file).toString('base64'));
		console.log(basename(file), result);
	}
} finally {
	await browser.close();
}
