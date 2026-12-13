import { test, expect, type Page } from '@playwright/test';

async function simulate(page: Page, text: string, confidence: number) {
	const visits: string[] = [];
	await page.context().route('https://www.qrz.com/**', async (r) => {
		visits.push(r.request().url());
		await r.fulfill({ contentType: 'text/html', body: 'Profile' });
	});
	await page.addInitScript(
		({ text, confidence }) => {
			if (location.hostname !== '127.0.0.1') return;
			navigator.mediaDevices.getUserMedia = () =>
				Promise.reject(new Error('Local capture unavailable'));
			class Recognition {
				onresult!: (e: unknown) => void;
				start() {
					for (const final of [false, true]) {
						const result = Object.assign([{ transcript: text, confidence }], { isFinal: final });
						this.onresult({ results: [result] });
					}
				}
				abort() {}
			}
			Object.assign(window, { SpeechRecognition: Recognition });
			new MutationObserver(() => {
				if (document.body?.innerText.includes('Did you say this?'))
					sessionStorage.setItem('reviewed', 'yes');
			}).observe(document, { subtree: true, childList: true });
		},
		{ text, confidence }
	);
	// Exercise the automatic same-tab fallback under a popup blocker.
	await page.addInitScript(() => {
		window.open = () => null;
	});
	await page.goto('./');
	await expect(page.getByText(/may send your audio/)).toBeVisible();
	await page.getByRole('button', { name: 'Use browser recognition' }).click();
	return visits;
}

test('opens one clear call without review, and never replays on return', async ({ page }) => {
	const visits = await simulate(page, 'Whiskey One Alpha Whiskey', 0.99);
	await expect(page).toHaveURL('https://www.qrz.com/db/W1AW');
	await page.goBack();
	await expect(page.getByRole('button', { name: /W1AW/ })).toBeVisible();
	expect(await page.evaluate(() => sessionStorage.getItem('reviewed'))).toBeNull();
	expect(visits).toEqual(['https://www.qrz.com/db/W1AW']);
});
test('opens a single valid final call exactly once even at low confidence', async ({ page }) => {
	const visits = await simulate(page, 'kilo five delta echo foxtrot', 0.3);
	await expect(page).toHaveURL('https://www.qrz.com/db/K5DEF');
	expect(visits).toEqual(['https://www.qrz.com/db/K5DEF']);
	await page.goBack();
	expect(await page.evaluate(() => sessionStorage.getItem('reviewed'))).toBeNull();
});
test('editing cancels error retry', async ({ page }) => {
	const visits = await simulate(page, 'not a call', 0.99);
	await expect(page.getByRole('alert')).toHaveText('Busted call sign');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByRole('textbox').fill('W1AW');
	await page.waitForTimeout(3650);
	await expect(page.getByRole('textbox')).toHaveValue('W1AW');
	expect(visits).toHaveLength(0);
});
test('hiding the page cancels a queued lookup', async ({ page }) => {
	const visits = await simulate(page, 'Whiskey One Alpha Whiskey', 0.99);
	await page.evaluate(() => {
		Object.defineProperty(document, 'hidden', { value: true, configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
	});
	await page.waitForTimeout(1200);
	expect(visits).toHaveLength(0);
});

test('a failed call remains available for correction until the operator retries', async ({
	page
}) => {
	const visits = await simulate(page, 'not a call', 0.99);
	await expect(page.getByRole('alert')).toHaveText('Busted call sign');
	await page.waitForTimeout(3800);
	await expect(page.getByRole('alert')).toHaveText('Busted call sign', { timeout: 500 });
	await page.evaluate(() => {
		document.dispatchEvent(new Event('visibilitychange'));
	});
	await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
	await page.getByRole('button', { name: 'Retry' }).click();
	await expect(page.getByText('Voice lookup unavailable')).toBeVisible();
	expect(visits).toHaveLength(0);
});

test('duplicate visibility and restore events never start a second simultaneous capture', async ({
	page
}) => {
	await page.addInitScript(() => {
		navigator.mediaDevices.getUserMedia = () => {
			sessionStorage.setItem('starts', String(Number(sessionStorage.getItem('starts')) + 1));
			return new Promise<MediaStream>(() => {});
		};
	});
	// Exercise the automatic same-tab fallback under a popup blocker.
	await page.addInitScript(() => {
		window.open = () => null;
	});
	await page.goto('./');
	const starts = () => page.evaluate(() => sessionStorage.getItem('starts'));
	await expect.poll(starts).toBe('1');
	await page.evaluate(() => {
		document.dispatchEvent(new Event('visibilitychange'));
		Object.defineProperty(document, 'hidden', { value: true, configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
		Object.defineProperty(document, 'hidden', { value: false, configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
		window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
	});
	expect(await starts()).toBe('2');
});
