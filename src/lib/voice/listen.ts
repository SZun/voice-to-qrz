import { defaults, type Profile, type Sample } from './profile';
import { assess } from './tune';
import { getModel, decoder, combine, spelledEvidence } from './local';
import { voiceFrames, watchSilence } from './capture';
import { previewCall } from '../callsign/interpret';
import type { Evidence } from '../lookup/decision';

interface Sink {
	profile?: Profile;
	measure?: (reading: Omit<Sample, 'expected'>) => void;
	ready(): void;
	partial: (call: string) => void;
	level: (value: number) => void;
	finish: (result: Evidence) => void;
	fail: (reason: 'gesture' | 'denied' | 'unavailable') => void;
}
export async function listen(signal: AbortSignal, sink: Sink) {
	try {
		const stream = await navigator.mediaDevices.getUserMedia({
			audio: {
				channelCount: 1,
				echoCancellation: true,
				noiseSuppression: true,
				autoGainControl: false
			}
		});
		const release = () => stream.getTracks().forEach((track) => track.stop());
		if (signal.aborted) {
			release();
			return;
		}
		signal.addEventListener('abort', release, { once: true });
		stream.getAudioTracks()[0].onended = () => {
			if (!signal.aborted) sink.fail('unavailable');
		};
		const context = new AudioContext({ sampleRate: 16000 });
		signal.addEventListener('abort', () => void context.close(), { once: true });
		if (context.state === 'suspended') {
			await Promise.race([context.resume(), new Promise((resolve) => setTimeout(resolve, 500))]);
			if (context.state === 'suspended') {
				sink.fail('gesture');
				return;
			}
		}
		const [model] = await Promise.all([getModel(), context.audioWorklet.addModule('./frames.js')]);
		if (signal.aborted) return;
		const node = new AudioWorkletNode(context, 'voice-frames');
		const source = context.createMediaStreamSource(stream);
		const profile = sink.profile ?? defaults;
		let peak = 0;
		const english =
			profile.letters && !sink.measure
				? null
				: decoder(model, false, (text) => {
						if (!signal.aborted) sink.partial(previewCall(text) ?? '');
					});
		const specialized = decoder(model, profile.letters ? 'letters' : true, (text) => {
			const candidate = previewCall(text);
			if (!signal.aborted && candidate) sink.partial(candidate);
		});
		const alternate = sink.measure
			? decoder(model, profile.letters ? true : 'letters', () => {})
			: null;
		const stalled = () => {
			if (!signal.aborted) sink.fail('unavailable');
		};
		let watchdog = setTimeout(stalled, 4000);
		const silence = watchSilence(
			() => {
				clearTimeout(watchdog);
				node.port.onmessage = null;
				source.disconnect();
				release();
				void Promise.all([english?.finish(), specialized.finish(), alternate?.finish()])
					.then(([a, b, c]) => {
						if (signal.aborted) return;
						if (a && c && sink.measure) {
							const { radio, letters, details } = assess(
								a,
								profile.letters ? c : b,
								profile.letters ? b : c,
								profile.letters
							);
							sink.measure({ radio, letters, details, peak });
						} else sink.finish(a ? combine(a, b) : spelledEvidence(b));
					})
					.catch(() => {
						if (!signal.aborted) sink.fail('unavailable');
					});
			},
			sink.measure
				? undefined
				: () => {
						if (!signal.aborted)
							sink.finish({
								call: null,
								final: true,
								stable: false,
								reliable: false,
								conflict: false
							});
					}
		);
		signal.addEventListener(
			'abort',
			() => {
				clearTimeout(watchdog);
				silence.stop();
				node.port.close();
				node.disconnect();
				source.disconnect();
				english?.stop();
				specialized.stop();
				alternate?.stop();
			},
			{ once: true }
		);
		const processFrame = voiceFrames(
			(frame) => {
				english?.feed(frame);
				specialized.feed(frame);
				alternate?.feed(frame);
			},
			silence.activity,
			profile.threshold
		);
		node.port.onmessage = (e: MessageEvent<Float32Array>) => {
			if (signal.aborted) return;
			clearTimeout(watchdog);
			watchdog = setTimeout(stalled, 4000);
			const level = processFrame(e.data);
			peak = Math.max(peak, level / 10);
			sink.level(level);
		};
		source.connect(node).connect(context.destination);
		sink.ready();
	} catch (error) {
		if (!signal.aborted)
			sink.fail(
				error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'unavailable'
			);
	}
}
