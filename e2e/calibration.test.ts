import { test, expect } from '@playwright/test';
test('the direct voice test waits for consent and never sends a training call to QRZ', async ({
	page
}) => {
	await page.addInitScript(() => {
		navigator.mediaDevices.getUserMedia = () => {
			sessionStorage.setItem('asked', '1');
			return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
		};
	});
	await page.goto('./?voice-test=1');
	await expect(page.getByRole('heading', { name: 'Voice test' })).toBeVisible();
	expect(await page.evaluate(() => sessionStorage.getItem('asked'))).toBeNull();
	await page.getByRole('button', { name: 'Start voice test' }).click();
	await expect(page.getByRole('alert')).toContainText('microphone');
	expect(await page.evaluate(() => localStorage.getItem('qrz.recent'))).toBeNull();
	await expect(page.getByRole('button', { name: 'Use browser recognition' })).toHaveCount(0);
});
