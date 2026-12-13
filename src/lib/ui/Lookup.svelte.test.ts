import { it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/svelte';
import Lookup from './Lookup.svelte';
afterEach(cleanup);
it('offers confirmation only for uncertain speech', () => {
	render(Lookup, { props: { mode: 'review', call: 'W1AW' } });
	expect(screen.getByText('Did you say this?')).toBeTruthy();
	expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy();
});
it.each(['listening', 'opening', 'retry', 'manual', 'denied', 'gesture', 'unavailable'] as const)(
	'skips confirmation during %s',
	(mode) => {
		render(Lookup, { props: { mode, call: 'K5ABC' } });
		expect(screen.queryByText('Did you say this?')).toBeNull();
		if (mode === 'retry')
			expect(screen.getByRole('alert').textContent).toContain('Busted call sign');
		if (mode === 'manual' || mode === 'denied') expect(screen.getByRole('textbox')).toBeTruthy();
		if (mode === 'gesture') expect(screen.getByText('Tap anywhere to begin')).toBeTruthy();
		if (mode === 'listening') expect(screen.getByText('K5ABC')).toBeTruthy();
	}
);
it('provides a real fixed-origin profile link when both navigation methods fail', () => {
	render(Lookup, { props: { mode: 'blocked', call: 'VE3NEA' } });
	expect(screen.getByRole('link').getAttribute('href')).toBe('https://www.qrz.com/db/VE3NEA');
});
it('keeps a typed call visible offline without showing a recognition error', () => {
	render(Lookup, { props: { mode: 'offline', call: 'VE3NEA' } });
	expect(screen.getByDisplayValue('VE3NEA')).toBeTruthy();
	expect(screen.queryByRole('alert')).toBeNull();
});

it('makes the current vocabulary clear before speaking', () => {
	render(Lookup, { props: { mode: 'listening', call: '', letters: true } });
	expect(screen.getByText(/Spell one call sign/i)).toBeTruthy();
});
it('shows the active radio setting even with a previous lookup', () => {
	render(Lookup, { props: { mode: 'listening', call: '', letters: false, last: 'K9A' } });
	expect(screen.getByText(/radio phonetics/i)).toBeTruthy();
});
