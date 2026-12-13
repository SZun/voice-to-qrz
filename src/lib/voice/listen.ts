import { getModel, decoder, combine } from './local';
import { voiceFrames, watchSilence } from './capture';
import { previewCall } from '../callsign/interpret';
import type { Evidence } from '../lookup/decision';

interface Sink {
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
		const english = decoder(model, false, (text) => {
			if (!signal.aborted) sink.partial(previewCall(text) ?? '');
		});
		const phonetic = decoder(model, true, (text) => {
			const candidate = previewCall(text);
			if (!signal.aborted && candidate) sink.partial(candidate);
		});
		const silence = watchSilence(() => {
			node.port.onmessage = null;
			source.disconnect();
			release();
			void Promise.all([english.finish(), phonetic.finish()])
				.then(([a, b]) => {
					if (!signal.aborted) sink.finish(combine(a, b));
				})
				.catch(() => {
					if (!signal.aborted) sink.fail('unavailable');
				});
		});
		signal.addEventListener(
			'abort',
			() => {
				silence.stop();
				node.port.close();
				node.disconnect();
				source.disconnect();
				english.stop();
				phonetic.stop();
			},
			{ once: true }
		);
		const processFrame = voiceFrames((frame) => {
			english.feed(frame);
			phonetic.feed(frame);
		}, silence.activity);
		node.port.onmessage = (e: MessageEvent<Float32Array>) => {
			if (!signal.aborted) sink.level(processFrame(e.data));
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
