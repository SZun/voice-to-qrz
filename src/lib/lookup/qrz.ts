const endpoint = 'https://xmldata.qrz.com/xml/current/';
export type Connection = { key: string; limited: boolean };
async function request(params: Record<string, string>, signal: AbortSignal, timeout: number) {
	const controller = new AbortController();
	const abort = () => controller.abort();
	signal.throwIfAborted();
	signal.addEventListener('abort', abort, { once: true });
	const timer = setTimeout(abort, timeout);
	try {
		const response = await fetch(endpoint, {
			method: 'POST',
			body: new URLSearchParams({ ...params, agent: 'VoiceToQRZ/1.0' }),
			credentials: 'omit',
			redirect: 'error',
			referrerPolicy: 'no-referrer',
			cache: 'no-store',
			signal: controller.signal
		});
		if (!response.ok) throw new Error('QRZ unavailable');
		const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
		if (xml.documentElement.localName !== 'QRZDatabase' || xml.doctype)
			throw new Error('Unexpected QRZ response');
		const session = xml.querySelector('QRZDatabase > Session');
		const key = session?.querySelector('Key')?.textContent?.trim();
		const error = session?.querySelector('Error')?.textContent?.trim();
		const limited = session?.querySelector('SubExp')?.textContent?.trim() === 'non-subscriber';
		return { key, error, limited, xml };
	} finally {
		clearTimeout(timer);
		signal.removeEventListener('abort', abort);
	}
}
export async function connect(
	username: string,
	password: string,
	signal: AbortSignal
): Promise<Connection> {
	const { key, error, limited } = await request({ username, password }, signal, 10000);
	if (!key || error) throw new Error('QRZ sign-in failed');
	return { key, limited };
}

export async function checkProfile(call: string, key: string, signal: AbortSignal) {
	try {
		const result = await request({ s: key, callsign: call }, signal, 1800);
		if (!result.key) return 'expired';
		const profile = result.xml.querySelector('QRZDatabase > Callsign');
		if (!profile && result.error?.toUpperCase() === 'NOT FOUND: ' + call) return 'missing';
		return !result.error && profile?.querySelector('call')?.textContent?.trim()
			? 'found'
			: 'unknown';
	} catch {
		return 'unknown';
	}
}
