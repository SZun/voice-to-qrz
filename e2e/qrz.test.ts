import { test, expect, type Page } from '@playwright/test';
import { signIn, api } from './qrz-fixture';

const profile = 'https://www.qrz.com/db/W1AW';
async function setup(page: Page) {
	await page.addInitScript(() => {
		navigator.mediaDevices.getUserMedia = () =>
			Promise.reject(new DOMException('Denied', 'NotAllowedError'));
	});
	await page
		.context()
		.route('https://www.qrz.com/**', (r) =>
			r.fulfill({ body: 'Profile', contentType: 'text/html' })
		);
	await page.goto('./');
	await expect(page.getByRole('textbox', { name: 'Call sign' })).toBeVisible();
}
async function lookup(page: Page, call: string) {
	const input = page.getByRole('textbox', { name: 'Call sign' });
	await input.fill(call);
	await input.press('Enter');
}
test('keeps the app open and isolates QRZ from its opener', async ({ page }) => {
	await setup(page);
	const home = page.url();
	const popup = page.waitForEvent('popup', { timeout: 4500 });
	await lookup(page, 'W1AW');
	const tab = await popup;
	await expect(tab).toHaveURL(profile);
	await expect(page).toHaveURL(home);
	expect(await tab.evaluate(() => window.opener === null)).toBe(true);
	await tab.close();
	await expect(page.getByRole('button', { name: /W1AW/ })).toBeVisible();
});
test('if the browser refuses a new tab, uses the current tab exactly once', async ({ page }) => {
	await setup(page);
	await page.evaluate(() => {
		window.open = () => {
			sessionStorage.setItem('popup', 'attempted');
			return null;
		};
	});
	await lookup(page, 'W1AW');
	await expect(page).toHaveURL(profile);
	await page.goBack();
	expect(await page.evaluate(() => sessionStorage.getItem('popup'))).toBe('attempted');
});

test('a confirmed missing QRZ call stays editable without opening a tab or recording history', async ({
	page
}) => {
	await setup(page);
	const requests = await signIn(page, '<Error>Not found: ZZ999ZZZZ</Error>');
	await lookup(page, 'ZZ999ZZZZ');
	await expect(page.getByRole('alert')).toHaveText('Busted call sign');
	expect(requests).toEqual(['login', 'ZZ999ZZZZ']);
	expect(page.context().pages()).toHaveLength(1);
	expect(await page.evaluate(() => localStorage.getItem('qrz.recent'))).toBe('[]');
	await page.getByRole('button', { name: 'Edit' }).click();
	await expect(page.getByRole('textbox')).toHaveValue('ZZ999ZZZZ');
});
test('a service failure still opens the profile automatically', async ({ page }) => {
	await setup(page);
	await signIn(page, '');
	await page.route(api, (r) => r.abort());
	const popup = page.waitForEvent('popup');
	await lookup(page, 'W1AW');
	await expect(await popup).toHaveURL(profile);
});
test('typing cancels a pending lookup without opening the old result', async ({ page }) => {
	await setup(page);
	await signIn(page, '');
	let release = () => {};
	const ready = new Promise<void>((resolve) => {
		release = resolve;
	});
	await page.route(api, async (r) => {
		await ready;
		await r.abort();
	});
	const pending = page.waitForRequest(api);
	await lookup(page, 'W1AW');
	await pending;
	await page.getByRole('button', { name: 'Type a call sign' }).click();
	release();
	await expect(page.getByRole('textbox')).toHaveValue('');
	expect(page.context().pages()).toHaveLength(1);
	expect(await page.evaluate(() => localStorage.getItem('qrz.recent'))).toBe('[]');
});
test('disconnecting stops pre-checks', async ({ page }) => {
	await setup(page);
	const requests = await signIn(page, '<Error>Not found: W1AW</Error>');
	await page.getByRole('button', { name: /QRZ check/ }).click();
	await page.getByRole('button', { name: 'Disconnect' }).click();
	const popup = page.waitForEvent('popup');
	await lookup(page, 'W1AW');
	await expect(await popup).toHaveURL(profile);
	expect(requests).toEqual(['login']);
});
