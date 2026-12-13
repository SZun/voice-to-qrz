import { it, expect, vi, afterEach } from 'vitest';
import { connect, checkProfile } from './qrz';
const endpoint = 'https://xmldata.qrz.com/xml/current/';
const session = '<Key>test-session</Key>';
function mockQRZ(data: string, call = '') {
	const fetch = vi.fn(() =>
		Promise.resolve(
			new Response(
				`<QRZDatabase xmlns="http://xmldata.qrz.com">${call}<Session>${data}</Session></QRZDatabase>`
			)
		)
	);
	vi.stubGlobal('fetch', fetch);
	return fetch;
}
afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});
it('sends credentials only in the body of a direct HTTPS POST and returns a session', async () => {
	const fetch = mockQRZ(session + '<SubExp>non-subscriber</SubExp>');
	const result = await connect('N0ABC', 'secret&? +', new AbortController().signal);
	expect(result).toEqual({ key: 'test-session', limited: true });
	expect(fetch).toHaveBeenCalledWith(
		endpoint,
		expect.objectContaining({
			method: 'POST',
			credentials: 'omit',
			cache: 'no-store',
			redirect: 'error',
			referrerPolicy: 'no-referrer',
			body: new URLSearchParams({
				username: 'N0ABC',
				password: 'secret&? +',
				agent: 'VoiceToQRZ/1.0'
			})
		})
	);
});
it('never treats an authentication error as a session', async () => {
	mockQRZ('<Error>Username / password required</Error>');
	await expect(connect('N0ABC', 'fixture', new AbortController().signal)).rejects.toThrow();
});
it.each([
	[session + '<Error>Not found: k4rx</Error>', '', 'missing'],
	[session + '<Error>Not found: K4R</Error>', '', 'unknown'],
	['<Error>Not found: K4RX</Error>', '', 'expired'],
	['<Error>Session Timeout</Error>', '', 'expired'],
	[session + '<Error>Subscription required</Error>', '', 'unknown'],
	[session, '', 'unknown'],
	[session, '<Callsign><call>K4RX</call></Callsign>', 'found'],
	[session + '<Error>Not found: K4RX</Error>', '<Callsign><call>K4RX</call></Callsign>', 'unknown']
])(
	'checks only an explicit missing response for the requested call %s %s',
	async (data, call, expected) => {
		const fetch = mockQRZ(data, call);
		expect(await checkProfile('K4RX', 'test-session', new AbortController().signal)).toBe(expected);
		expect(fetch).toHaveBeenCalledWith(
			endpoint,
			expect.objectContaining({
				body: new URLSearchParams({ s: 'test-session', callsign: 'K4RX', agent: 'VoiceToQRZ/1.0' })
			})
		);
	}
);
it('allows navigation when QRZ is slow', async () => {
	vi.useFakeTimers();
	vi.stubGlobal(
		'fetch',
		vi.fn(
			(_url: string, { signal }: { signal: AbortSignal }) =>
				new Promise((_resolve, reject) =>
					signal.addEventListener('abort', () => reject(new Error('abort')))
				)
		)
	);
	const result = checkProfile('K4RX', 'test-session', new AbortController().signal);
	await vi.advanceTimersByTimeAsync(2000);
	expect(await result).toBe('unknown');
});
it('never treats an HTML error or broken XML as a missing call', async () => {
	vi.stubGlobal('fetch', () => Promise.resolve(new Response('<html>Not found: K4RX</html>')));
	expect(await checkProfile('K4RX', 'test-session', new AbortController().signal)).toBe('unknown');
});

it('ignores missing-call text in a failed HTTP response', async () => {
	vi.stubGlobal('fetch', () =>
		Promise.resolve(
			new Response(
				'<QRZDatabase><Session><Key>key</Key><Error>Not found: W1AW</Error></Session></QRZDatabase>',
				{ status: 503 }
			)
		)
	);
	expect(await checkProfile('W1AW', 'key', new AbortController().signal)).toBe('unknown');
});
