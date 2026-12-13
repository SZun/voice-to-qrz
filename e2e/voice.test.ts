import { test, expect } from '@playwright/test';
test('permission denial leaves manual entry and no confirmation', async ({ page }) => {
	await page.addInitScript(() => {
		navigator.mediaDevices.getUserMedia = () =>
			Promise.reject(new DOMException('Denied', 'NotAllowedError'));
	});
	await page.goto('./');
	await expect(page.getByText(/Microphone access is blocked/)).toBeVisible();
	await expect(page.getByRole('textbox', { name: 'Call sign' })).toBeVisible();
	await expect(page.getByText('Did you say this?')).toHaveCount(0);
});
test('keeps distinct local history, restores theme, reopens without review', async ({ page }) => {
	await page.addInitScript(() => {
		navigator.mediaDevices.getUserMedia = () =>
			Promise.reject(new DOMException('Denied', 'NotAllowedError'));
		localStorage.setItem(
			'qrz.recent',
			JSON.stringify([
				{ call: 'W1AW', at: Date.now() },
				{ call: 'W1AW', at: Date.now() - 1 },
				{ call: 'K5ABC', at: 1 }
			])
		);
	});
	await page.context().route('https://www.qrz.com/**', (r) => r.fulfill({ body: 'Profile' }));
	await page.goto('./');
	await page.getByRole('button', { name: /theme/i }).click();
	const theme = await page.locator('html').getAttribute('data-theme');
	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-theme', theme!);
	await expect(page.getByRole('button', { name: /K5ABC/ })).toHaveCount(0);
	const tab = page.waitForEvent('popup');
	await page.getByRole('button', { name: /W1AW/ }).click();
	await expect(await tab).toHaveURL('https://www.qrz.com/db/W1AW');
});
test('keeps theme and manual entry usable when local storage is unavailable', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(window, 'localStorage', {
			get() {
				throw new Error('storage disabled');
			}
		});
		navigator.mediaDevices.getUserMedia = () =>
			Promise.reject(new DOMException('Denied', 'NotAllowedError'));
	});
	await page.goto('./');
	await expect(page.getByRole('textbox')).toBeVisible();
	await page.getByRole('button', { name: /theme/i }).click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
