import { test, expect, webkit, devices } from '@playwright/test';
test('Pages serves the checked model, worklet and license under the repository path', async ({
	request
}) => {
	const model = await request.head('model-en-0.15.tar.gz');
	expect(model.ok()).toBeTruthy();
	const size = Number(model.headers()['content-length']);
	expect(size).toBeGreaterThan(30_000_000);
	expect(size).toBeLessThan(50_000_000);
	expect((await request.get('frames.js')).ok()).toBeTruthy();
	expect((await request.get('model-license.txt')).ok()).toBeTruthy();
});
test('iPhone-sized WebKit keeps manual entry and history inside the viewport', async ({
	baseURL
}) => {
	const browser = await webkit.launch();
	try {
		const page = await browser.newPage({ ...devices['iPhone 13'], baseURL });
		await page.addInitScript(() => {
			Object.defineProperty(navigator, 'mediaDevices', {
				value: { getUserMedia: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) }
			});
		});
		await page.goto('./');
		await expect(page.getByRole('textbox')).toBeVisible();
		await expect(page.getByText('Recent lookups')).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
			true
		);
	} finally {
		await browser.close();
	}
});

test('the tab icon and header share the radio artwork under the Pages path', async ({
	page,
	baseURL
}) => {
	await page.goto('./?voice-test=1');
	const href = await page
		.locator('link[rel="icon"]')
		.evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));
	expect(href).toEqual([new URL('favicon.svg', baseURL).href]);
	const icon = await page.request.get(href[0]);
	expect(icon.headers()['content-type']).toContain('image/svg+xml');
	const radio = page.locator('header svg use');
	await expect(radio).toHaveAttribute('href', /favicon\.svg#radio$/);
	await expect
		.poll(() => radio.evaluate((node) => (node as SVGUseElement).getBBox().width))
		.toBeGreaterThan(25);
});
