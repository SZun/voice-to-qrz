import { render, screen, fireEvent, cleanup } from '@testing-library/svelte';
import { expect, it, vi, afterEach } from 'vitest';
import VoiceTest from './VoiceTest.svelte';
import { training, checks, profileKey } from '../voice/profile';
import { listen } from '../voice/listen';
vi.mock('../voice/listen', () => ({ listen: vi.fn() }));
afterEach(() => {
	cleanup();
	localStorage.clear();
	vi.resetAllMocks();
});
it('fits four calls, checks four different calls, saves only settings, and supports reset', async () => {
	const signals: AbortSignal[] = [];
	const calls = [...training, ...checks];
	vi.mocked(listen).mockImplementation((signal, sink) => {
		const expected = calls[signals.length];
		signals.push(signal);
		sink.ready();
		sink.measure?.({ radio: null, letters: expected, peak: 0.025 });
		return Promise.resolve();
	});
	render(VoiceTest);
	expect(listen).not.toHaveBeenCalled();
	for (const [i, call] of calls.entries()) {
		await fireEvent.click(
			screen.getByRole('button', { name: i === 0 ? 'Start voice test' : 'Next call' })
		);
		expect(screen.getAllByText(call).length).toBeGreaterThan(0);
		expect(signals[i].aborted).toBe(true);
		expect(localStorage.getItem(profileKey)).toBeNull();
	}
	await fireEvent.click(screen.getByRole('button', { name: 'See results' }));
	expect(screen.getByText('4 of 4')).toBeTruthy();
	await fireEvent.click(screen.getByRole('button', { name: 'Save on this device' }));
	expect(JSON.parse(localStorage.getItem(profileKey)!)).toEqual({
		letters: true,
		threshold: 0.005
	});
	await fireEvent.click(screen.getByRole('button', { name: 'Reset voice settings' }));
	expect(localStorage.getItem(profileKey)).toBeNull();
});
it('keeps previous settings when a new voice check fails', async () => {
	const stored = '{"threshold":0.01,"letters":true}';
	localStorage.setItem(profileKey, stored);
	vi.mocked(listen).mockImplementation((signal, sink) => {
		sink.ready();
		sink.measure?.({ letters: null, radio: null, peak: 0.03 });
		return Promise.resolve();
	});
	render(VoiceTest);
	for (let i = 0; i < 8; i++)
		await fireEvent.click(
			screen.getByRole('button', { name: i ? 'Next call' : 'Start voice test' })
		);
	await fireEvent.click(screen.getByRole('button', { name: 'See results' }));
	expect(screen.queryByRole('button', { name: 'Save on this device' })).toBeNull();
	expect(localStorage.getItem(profileKey)).toEqual(stored);
});

it('shows separate readings for missed letters and clears them on restart', async () => {
	vi.mocked(listen).mockImplementation((_signal, sink) => {
		sink.ready();
		sink.measure?.({
			letters: null,
			radio: null,
			peak: 0.03,
			details: { english: 'D3DEF', spelled: 'W3DEF', action: 'retry' }
		});
		return Promise.resolve();
	});
	render(VoiceTest);
	for (let i = 0; i < 8; i++)
		await fireEvent.click(
			screen.getByRole('button', { name: i ? 'Next call' : 'Start voice test' })
		);
	await fireEvent.click(screen.getByRole('button', { name: 'See results' }));
	expect(screen.getByText('Spelled letter details')).toBeTruthy();
	expect(screen.getAllByText('D3DEF')).toHaveLength(4);
	expect(screen.getAllByText('Retry')).toHaveLength(4);
	expect(localStorage.length).toBe(0);
	await fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
	expect(screen.queryByText('D3DEF')).toBeNull();
});
