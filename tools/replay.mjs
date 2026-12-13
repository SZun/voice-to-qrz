// Run private WAVs through the actual audio graph. Intercept every external request.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
	const page = await browser.newPage();
	let opened = '';
	await page.context().route('**/*', (route) => {
		const url = new URL(route.request().url());
		if (url.hostname === '127.0.0.1') return route.continue();
		if (url.hostname === 'www.qrz.com') opened = url.pathname.split('/').pop();
		return route.fulfill({ status: 204 });
	});
	await page.addInitScript(() => {
		navigator.mediaDevices.getUserMedia = () => {
			const audio = new AudioContext();
			const output = audio.createMediaStreamDestination();
			window.inject = async (wav) => {
				await audio.resume();
				const player = audio.createBufferSource();
				player.buffer = await audio.decodeAudioData(
					Uint8Array.from(atob(wav), (c) => c.charCodeAt(0)).buffer
				);
				player.connect(output);
				player.start();
				return player.buffer.duration;
			};
			return Promise.resolve(output.stream);
		};
	});
	for (const file of process.argv.slice(2)) {
		for (const tab of page.context().pages()) if (tab !== page) await tab.close();
		opened = '';
		await page.goto('http://127.0.0.1:5173/voice-to-qrz/');
		await page.getByText('Listening…').waitFor();
		await page.waitForTimeout(400);
		const start = Date.now();
		const duration = await page.evaluate(
			(wav) => window.inject(wav),
			readFileSync(file).toString('base64')
		);
		let outcome = 'timeout';
		for (let i = 0; i < 160; i++) {
			if (opened) {
				outcome = 'open';
				break;
			}
			const text = await page
				.locator('main')
				.innerText({ timeout: 500 })
				.catch(() => '');
			if (text.includes('Did you say this?')) {
				outcome = 'review';
				break;
			}
			if (text.includes('Busted call sign')) {
				outcome = 'retry';
				break;
			}
			await page.waitForTimeout(50);
		}
		const elapsed = Math.round(Date.now() - start - duration * 1000);
		const call =
			opened ||
			(await page
				.locator('strong')
				.first()
				.textContent({ timeout: 500 })
				.catch(() => ''));
		console.log(basename(file), outcome, call.trim(), elapsed, 'ms after file end');
	}
} finally {
	await browser.close();
}
