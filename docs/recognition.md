# Recognition measurements

## What runs locally

The default path uses the [Vosk small English 0.15 model](https://alphacephei.com/vosk/models) with the worker supplied by vosk-browser. The packaged model is about 39 MiB. The dynamically loaded recognizer bundle adds about 5.5 MiB before transport compression. The initial load depends on the network and browser cache. The model license is included in the site.

In radio mode the capture path sends mono 16 kHz audio to two recognizers. One accepts unrestricted English, the other uses a phonetic vocabulary. Both process speech as it arrives. An energy gate suppresses quiet frames before speech, keeping three 64 ms frames and aligning the first strong sample in the onset frame with 144 ms of lead-in when available. After one second of silence the app stops the microphone and evaluates both results.

The default and saved spelled profiles use only the letter recognizer for live local lookups. One complete final call that passes format validation opens immediately, regardless of confidence or suffix. A dropped or misheard character can produce a different valid call. QRZ determines whether a profile exists. Incomplete calls, correction requests and multiple calls require a retry or edit.

In radio mode, a single valid call opens automatically. If two different valid calls compete, strong phonetic evidence paired with weak dictation goes to review. Unresolved disagreement requires a repeat. The optional browser engine also opens a single valid final result directly. The voice test runs all three local recognizers for comparison and never navigates.

After three near-silent frames, the input can pick up quieter speech. A low-level onset gets up to 8× gain before decoding. A louder frame disables the boost before it can clip. With a healthy audio stream the app waits for speech. If audio frames stop arriving for four seconds, the microphone is reported unavailable. If there is no full pause within 12 seconds of speech starting, the app stops without navigating. Failed lookups wait for an explicit retry or edit.

The browser tests in `e2e/spelling.test.ts` inject synthetic speech into a fresh browser with the real local model. They intercept QRZ navigation and verify the exact destination. WebKit emulation cannot verify a physical iPhone microphone.

## Historical synthetic checks on macOS

These measurements use a single synthesized voice in Chromium. The five initial development examples covered natural speech, an international call, unusual phonetics, a short call and overlapping voices. The overlapping recording produced conflicting results and was rejected.

On a second set of ten development calls, the first implementation opened four, prompted on two and rejected four. Four rejections came from ordinary dictation confusing phonetics. After giving clear phonetic results precedence for review, the same calls produced four automatic and six reviewed results. This set was used for tuning.

On ten new clips decoded as whole files, nine of ten produced the intended candidate. Two went directly to QRZ, seven needed confirmation and one required a repeat. There were no incorrect automatic opens. Prepending 192 ms of silence before replaying those same files changed the result to four automatic and six reviewed, all correct. Whole-file timing includes decoding the entire clip and cannot measure hands-free responsiveness.

## Historical streaming replay

The same ten new WAVs were replayed in real time through the browser capture path with simulated microphone input and intercepted QRZ navigation. All ten displayed the intended call. Three opened automatically, seven prompted, none opened incorrectly and none required retry. Elapsed time is measured from the end of each file to the observed action. It includes browser scheduling and polling, excludes cold startup and QRZ loading, and can vary with trailing silence. The review rate is a practical limitation for hands-free use.

| Expected | Candidate | Action | Elapsed ms |
| -------- | --------- | ------ | ---------- |
| 9A1BC    | 9A1BC     | open   | 1112       |
| DL4AA    | DL4AA     | review | 1050       |
| F8XY     | F8XY      | open   | 1002       |
| G5T      | G5T       | review | 1058       |
| JA2DEF   | JA2DEF    | review | 988        |
| K2XYZ    | K2XYZ     | review | 1065       |
| K6XYZ    | K6XYZ     | open   | 1021       |
| N4K      | N4K       | review | 1053       |
| VE2AB    | VE2AB     | review | 1063       |
| W3DEF    | W3DEF     | review | 1038       |

## Reproduction

Start the dev server. Use private WAV files stored outside the repository. These tools print results to the terminal. Keep output containing personal call signs private.

```sh
node tools/benchmark.mjs /path/to/samples/*.wav
node tools/replay.mjs /path/to/samples/*.wav
```

The first command compares both vocabulary modes directly. The second injects samples into a browser audio stream and intercepts profile navigation. Record the expected call separately, then count exact candidates, automatic opens, reviews, misses, false opens and response times. Run quiet speech, foreground speech over radio traffic and radio-only audio separately. Keep evaluation recordings distinct from calibration recordings.

No human voice samples or real mobile devices were available. Verify the 95% quiet recognition and two-second navigation goals on the intended hardware. The energy gate does not identify the speaker. A sufficiently loud radio can trigger a lookup.
