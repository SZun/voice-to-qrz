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

it('stops once without submitting a truncated call when noise prevents silence', () => {
	vi.useFakeTimers();
	const finish = vi.fn(),
		expired = vi.fn();
	const gate = watchSilence(finish, expired);
	vi.advanceTimersByTime(30000);
	expect(expired).not.toHaveBeenCalled();
	for (let i = 0; i < 12; i++) {
		gate.activity(true);
		vi.advanceTimersByTime(1000);
	}
	expect(expired).toHaveBeenCalledOnce();
	expect(finish).not.toHaveBeenCalled();
	gate.stop();
	vi.advanceTimersByTime(15000);
	expect(expired).toHaveBeenCalledOnce();
});
it('cancels the noise deadline on a normal finish or cancellation', () => {
	vi.useFakeTimers();
	const finish = vi.fn(),
		expired = vi.fn();
	const gate = watchSilence(finish, expired);
	gate.activity(true);
	gate.activity(false);
	vi.advanceTimersByTime(1000);
	expect(finish).toHaveBeenCalledOnce();
	gate.activity(true);
	gate.stop();
	vi.advanceTimersByTime(30000);
	expect(expired).not.toHaveBeenCalled();
});

it('keeps a consistent lead-in when a spoken letter starts at different frame offsets', () => {
	for (const offset of [0, 320, 800]) {
		const audio: number[] = [];
		const capture = voiceFrames((frame) => audio.push(...frame), vi.fn());
		for (let i = 0; i < 5; i++) capture(new Float32Array(1024));
		capture(new Float32Array(1024).fill(0.08, offset));
		capture(new Float32Array(1024).fill(0.08));
		expect(audio.findIndex((value) => value > 0)).toBe(2304);
		expect(audio.filter((value) => value > 0)).toHaveLength(2048 - offset);
	}
});

it('detects a soft voice after a quiet lead-in while ignoring steady low noise', () => {
	const frame = (value: number) => new Float32Array(1024).fill(value);
	const activity = vi.fn();
	const quiet = voiceFrames(vi.fn(), activity);
	for (let i = 0; i < 8; i++) quiet(frame(0.0003));
	quiet(frame(0.006));
	expect(activity).toHaveBeenLastCalledWith(true);
	const noisy = voiceFrames(vi.fn(), activity);
	for (let i = 0; i < 8; i++) noisy(frame(0.006));
	expect(activity).toHaveBeenLastCalledWith(false);
});

it('boosts quiet speech for decoding without clipping louder frames or inflating the meter', () => {
	const peaks: number[] = [];
	const input = voiceFrames((frame) => peaks.push(Math.max(...frame)), vi.fn());
	for (let i = 0; i < 4; i++) input(new Float32Array(1024));
	const meter = input(new Float32Array(1024).fill(0.006));
	expect(meter).toBeCloseTo(0.06);
	expect(peaks.at(-1)).toBeGreaterThan(0.03);
	input(new Float32Array(1024).fill(0.8));
	expect(peaks.at(-1)).toBeCloseTo(0.8);
});
