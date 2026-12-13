import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
test('local WASM worker recognizes an injected WAV through capture', async ({ page }) => {
	const file = process.env.QRZ_TEST_WAV;
	await page.addInitScript(() => {
		localStorage.setItem('qrz.voice.v1', JSON.stringify({ letters: false, threshold: 0.012 }));
		const source = new AudioContext();
		let output: MediaStreamAudioDestinationNode;
		navigator.mediaDevices.getUserMedia = () => {
			output = source.createMediaStreamDestination();
			return Promise.resolve(output.stream);
		};
		Object.assign(window, {
			playSample: async (data: string) => {
				await source.resume();
				const player = source.createBufferSource();
				player.buffer = await source.decodeAudioData(
					Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer
				);
				player.connect(output);
				player.start();
			}
		});
	});
	await page.context().route('https://www.qrz.com/**', (r) => r.fulfill({ body: 'profile' }));
	// Exercise the automatic same-tab fallback under a popup blocker.
	await page.addInitScript(() => {
		window.open = () => null;
	});
	await page.goto('./');
	const gesture = page.getByText('Tap anywhere to begin');
	await expect(gesture.or(page.getByText('Listening…'))).toBeVisible({ timeout: 20000 });
	if (await gesture.isVisible()) await gesture.click();
	await expect(page.getByText('Listening…')).toBeVisible({ timeout: 20000 });
	if (file) {
		await page.evaluate(
			(data) =>
				(window as unknown as Window & { playSample: (v: string) => Promise<void> }).playSample(
					data
				),
			readFileSync(file).toString('base64')
		);
		await expect(page).toHaveURL('https://www.qrz.com/db/W1AW', { timeout: 9000 });
	}
});
