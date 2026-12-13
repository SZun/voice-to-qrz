# Speech model comparison and personal voice check

December 13, 2026

## Recommendation

Keep the small Vosk model for the static site. Give each browser a choice of a phonetic or letter vocabulary based on the operator’s own test. The larger Vosk download did not buy an exact match in this probe. Prompted Whisper base.en is the best candidate to benchmark next on noisy real speech. A one-call advantage on simulated interference is too small to justify changing the default engine and increasing the download.

[Alpha Cephei’s model catalogue](https://alphacephei.com/vosk/models) lists the small English 0.15 model at 40 MB and the dynamic-graph English 0.22 model at 128 MB. Its published benchmarks concern general speech. The app needs the entire identifier to be correct. A single wrong letter matters.

## Local comparison

These are exact call matches from the same TypeScript interpreter used by the app, before the app's two-decoder confidence check. Each row is a decoder configuration. A match here does not imply automatic navigation.

| Decoder                                                  | English phonetics, quiet | Spoken letters, quiet | Phonetics with competing voice |
| -------------------------------------------------------- | -----------------------: | --------------------: | -----------------------------: |
| Vosk small English 0.15, unrestricted                    |                    16/20 |                   2/5 |                              — |
| Vosk small English 0.15, current radio vocabulary        |                    20/20 |                   0/5 |                          15/20 |
| Vosk small English 0.15, separate letter vocabulary      |                     0/20 |                   3/5 |                              — |
| Vosk English 0.22 lgraph, unrestricted                   |                    16/20 |                   2/5 |                              — |
| Vosk English 0.22 lgraph, radio vocabulary               |                    20/20 |                   0/5 |                              — |
| Whisper base.en Q5_1, no prompt                          |                    15/20 |                   3/5 |                              — |
| Whisper base.en Q5_1, radio prompt                       |                    20/20 |                   2/5 |                          16/20 |
| sherpa-onnx streaming Zipformer English 20M int8, greedy |                     0/20 |                   0/5 |                              — |

A dash means untested. These native Mac runs used macOS Samantha synthetic speech, mono 16 kHz PCM, 192 ms leading silence and 500 ms trailing silence. For the overlap stress test a different synthetic call began at the same time at one quarter amplitude. Both voices used the same synthesizer. The result cannot establish accuracy on the operator, actual radio noise or live mobile audio. The small letter set in particular cannot rank engines reliably.

The calls were 9A1BC, DL4AA, F8XY, G5T, JA2DEF, K2XYZ, K6XYZ, N4K, VE2AB, W3DEF, DL1ABC, F6ABC, G4ABC, JA1ABC, K1ABC, K5ABC, N0ABC, VE7ABC, W2XYZ and W9XYZ. Spelled trials used G4ABC, K5DEF, N0ABC, VE3ABC and W1AW. Whisper used independent calls and a prompt listing the international phonetic alphabet and English digits without expected identifiers. The [quantized base.en weights](https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-base.en-q5_1.bin) are 59.7 MB before runtime code. The [whisper.cpp browser demo](https://github.com/ggml-org/whisper.cpp/blob/master/examples/whisper.wasm/README.md) shows a WebAssembly option. Native timing does not predict browser speed.

The [small streaming Zipformer](https://k2-fsa.github.io/sherpa/onnx/pretrained_models/small-online-models.html) often lost initial syllables in this configuration. This is a result for the tested int8 greedy decoder only. [Context biasing](https://k2-fsa.github.io/sherpa/onnx/hotwords/index.html) needs modified beam search, which was not tested.

## What the voice test changes

Open [Voice test](https://szun.github.io/voice-to-qrz/?voice-test=1) in the browser used for lookups. The test begins only on explicit activation. It compares the radio mode (unrestricted English paired with radio words) against independent letter recognition. All three run locally on the same audio. The expected identifier never goes into a recognizer. Direct lookup and the browser-managed fallback are disabled during testing.

Four examples select the vocabulary with more exact matches, favoring phonetics on a tie. The activation threshold is one fifth of the upper middle peak frame RMS, bounded between 0.004 and 0.012. A quieter speaker can activate the input more easily. Increased sensitivity can also pick up radio traffic. Four different calls then check the frozen settings. Saving requires at least three correct and no worse than the radio vocabulary on the same captured check calls. The check compares vocabulary choices under the same threshold. It does not independently measure the benefit of the threshold or certify 95% accuracy.

Only the selected vocabulary flag and a numeric microphone threshold persist when the operator saves. Repeat on a different browser or device. Reset restores the defaults. No audio, word transcripts, test history or speaker identity is stored. The test adjusts input and decoding settings. [Vosk’s acoustic adaptation guidance](https://alphacephei.com/vosk/adaptation) describes a separate training process requiring substantially more labeled speech.
