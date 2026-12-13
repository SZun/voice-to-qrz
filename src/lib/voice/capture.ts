export function watchSilence(finish: () => void) {
	let heard = false,
		timer: ReturnType<typeof setTimeout> | undefined;
	function stop() {
		clearTimeout(timer);
		timer = undefined;
		heard = false;
	}
	return {
		stop,
		activity(this: void, speaking: boolean) {
			if (speaking) {
				stop();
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
	return (frame: Float32Array) => {
		let power = 0;
		for (const x of frame) power += x * x;
		const rms = Math.sqrt(power / frame.length);
		const active = rms > threshold;
		activity(active);
		if (active) started = true;
		if (started) {
			for (const saved of lead) feed(saved);
			lead.length = 0;
			feed(frame);
		} else {
			lead.push(frame);
			if (lead.length > 3) lead.shift();
		}
		return Math.min(1, rms * 10);
	};
}
