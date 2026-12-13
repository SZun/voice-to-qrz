import { test, expect } from '@playwright/test';
test('old voice test bookmarks open lookup and preserve saved preferences', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem('qrz.voice.v1', '{"letters":true,"threshold":0.006}');
		navigator.mediaDevices.getUserMedia = () =>
			Promise.reject(new DOMException('Denied', 'NotAllowedError'));
	});
	await page.goto('./?voice-test=1');
	await expect(page.getByText(/voice test/i)).toHaveCount(0, { timeout: 2000 });
	await expect(page.getByRole('textbox', { name: 'Call sign' })).toBeVisible();
	expect(await page.evaluate(() => localStorage.getItem('qrz.voice.v1'))).toBe(
		'{"letters":true,"threshold":0.006}'
	);
});
