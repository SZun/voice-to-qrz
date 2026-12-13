import { expect, type Page } from '@playwright/test';
export const api = 'https://xmldata.qrz.com/xml/current/';
export async function signIn(page: Page, result: string) {
	const requests: string[] = [];
	await page.route(api, async (r) => {
		const body = new URLSearchParams(r.request().postData() ?? '');
		const login = body.has('username');
		requests.push(login ? 'login' : (body.get('callsign') ?? ''));
		const data = login ? '<SubExp>non-subscriber</SubExp>' : result;
		await r.fulfill({
			headers: { 'access-control-allow-origin': '*' },
			contentType: 'text/xml',
			body: `<QRZDatabase xmlns="http://xmldata.qrz.com"><Session><Key>test-session</Key>${data}</Session></QRZDatabase>`
		});
	});
	await page.getByRole('button', { name: /QRZ check/ }).click({ timeout: 3000 });
	await page.getByLabel('QRZ username').fill('N0ABC');
	await page.getByLabel('QRZ password').fill('sample-password');
	await page.getByRole('button', { name: 'Connect to QRZ' }).click();
	await expect(page.getByRole('button', { name: /QRZ check.*Limited/ })).toBeVisible();
	expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toMatch(
		/sample-password|test-session/
	);
	return requests;
}
