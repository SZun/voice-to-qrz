import { test, expect } from '@playwright/test';
test('correct an invalid call and go directly to the matching QRZ profile', async ({ page }) => {
	const requests: string[] = [];
	await page.context().route('https://www.qrz.com/**', async (route) => {
		requests.push(route.request().url());
		await route.fulfill({ contentType: 'text/html', body: '<h1>QRZ profile</h1>' });
	});
	// Exercise the automatic same-tab fallback under a popup blocker.
	await page.addInitScript(() => {
		window.open = () => null;
	});
	await page.goto('./');
	const call = page.getByRole('textbox', { name: 'Call sign' });
	await expect(call).toBeVisible();
	await call.fill('W1AW/P');
	await page.getByRole('button', { name: 'Open QRZ' }).click();
	await expect(page.getByRole('alert')).toContainText('Busted call sign');
	await expect(call).toHaveValue('W1AW/P');
	expect(requests).toEqual([]);
	await call.fill(' w1aw ');
	await call.press('Enter');
	await expect(page).toHaveURL('https://www.qrz.com/db/W1AW');
	expect(requests).toEqual(['https://www.qrz.com/db/W1AW']);
});
