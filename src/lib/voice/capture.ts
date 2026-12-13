export function watchSilence(finish: () => void, expired?: () => void) {
	let heard = false,
		deadline: ReturnType<typeof setTimeout> | undefined,
		timer: ReturnType<typeof setTimeout> | undefined;
	function stop() {
		clearTimeout(deadline);
		clearTimeout(timer);
		timer = undefined;
		heard = false;
	}
	return {
		stop,
		activity(this: void, speaking: boolean) {
			if (speaking) {
				clearTimeout(timer);
				timer = undefined;
				if (!heard && expired)
					deadline = setTimeout(() => {
						stop();
						expired();
					}, 12000);
				heard = true;
			} else if (heard && timer === undefined)
				timer = setTimeout(() => {
					stop();
					finish();
				}, 1000);
		}
	};
}
export function voiceFrames(
	feed: (frame: Float32Array) => void,
	activity: (active: boolean) => void,
	threshold = 0.012
) {
	const lead: Float32Array[] = [];
	let started = false;
	let quietFrames = 0;
	let gate = threshold;
	let gain = 1;
	function send(buffer: Float32Array) {
		if (gain > 1) {
			for (const value of buffer)
				if (Math.abs(value) * gain > 1) {
					gain = 1;
					break;
				}
		}
		feed(gain === 1 ? buffer : buffer.map((value) => value * gain));
	}
	return (frame: Float32Array) => {
		let power = 0;
		for (const x of frame) power += x * x;
		const rms = Math.sqrt(power / frame.length);
		// Allow a quieter onset after 192 ms of near silence. Never
		// increase sensitivity while someone is speaking.
		if (!started && quietFrames >= 3) gate = Math.min(threshold, 0.004);
		quietFrames = rms < 0.001 ? quietFrames + 1 : 0;
		const active = rms > gate;
		activity(active);
		if (active && !started) {
			started = true;
			if (rms < 0.012) gain = 8;
		}
		if (started) {
			// Align speech to a consistent point in the decoder's input even
			// when it starts midway through a 64 ms worklet frame.
			if (lead.length === 3) {
				const onset = frame.findIndex((sample) => Math.abs(sample) >= gate);
				const leadSamples = 2304; // 144 ms at 16 kHz
				let skip = Math.max(0, lead.length * frame.length + onset - leadSamples);
				for (const saved of lead) {
					if (skip < saved.length) send(saved.subarray(skip));
					skip = Math.max(0, skip - saved.length);
				}
			} else for (const saved of lead) send(saved);
			lead.length = 0;
			send(frame);
		} else {
			lead.push(frame);
			if (lead.length > 3) lead.shift();
		}
		return Math.min(1, rms * 10);
	};
}
