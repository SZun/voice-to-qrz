import { expect, it, vi, afterEach } from 'vitest';
import { watchSilence, voiceFrames } from './capture';
afterEach(() => vi.useRealTimers());
it('waits indefinitely for onset and ends once after a full second of silence', () => {
	vi.useFakeTimers();
	const end = vi.fn(),
		gate = watchSilence(end);
	gate.activity(false);
	vi.advanceTimersByTime(120000);
	expect(end).not.toHaveBeenCalled();
	gate.activity(true);
	gate.activity(false);
	vi.advanceTimersByTime(950);
	gate.activity(true);
	gate.activity(false);
	vi.advanceTimersByTime(999);
	gate.activity(false);
	expect(end).not.toHaveBeenCalled();
	vi.advanceTimersByTime(1);
	expect(end).toHaveBeenCalledOnce();
	gate.activity(false);
	vi.advanceTimersByTime(1000);
	expect(end).toHaveBeenCalledOnce();
	gate.activity(true);
	gate.activity(false);
	gate.stop();
	vi.advanceTimersByTime(1000);
	expect(end).toHaveBeenCalledOnce();
});
it('ignores idle noise and preserves the start of speech', () => {
	const feed = vi.fn(),
		activity = vi.fn();
	const input = voiceFrames(feed, activity);
	const quiet = new Float32Array(1024).fill(0.0001);
	for (let i = 0; i < 99; i++) input(quiet);
	expect(feed).not.toHaveBeenCalled();
	input(new Float32Array(1024).fill(0.1));
	expect(activity).toHaveBeenLastCalledWith(true);
	expect(feed).toHaveBeenCalledTimes(4);
	input(quiet);
	expect(activity).toHaveBeenLastCalledWith(false);
});
it('uses the calibrated input threshold for quiet speech', () => {
	const feed = vi.fn();
	const input = voiceFrames(feed, vi.fn(), 0.005);
	input(new Float32Array(1024).fill(0.007));
	expect(feed).toHaveBeenCalledOnce();
});
