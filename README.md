# Voice to QRZ

Open the page and allow the microphone. Wait for **Listening…** and spell a call sign such as “K four R X”. A fresh browser uses spelled letters. If the browser has saved radio phonetics, say “Kilo four Romeo X-ray” or reset the saved settings in Voice test. Pause for one second. One complete, validly formatted call opens QRZ in the same tab without a click. A misheard letter can still lead to a different valid call. Back returns to the app. If the browser requires a gesture, tap the screen or use the keyboard to activate “Tap anywhere to begin”.

- **Did you say this?** offers Open QRZ, Edit and Retry. This prompt is reserved for competing call signs in radio phonetics mode.
- **Busted call sign** means the app could not interpret a single usable call. The microphone stops. Choose Retry to speak again or Edit to correct the call. QRZ itself handles missing profiles.
- **Type a call sign** works without speech recognition. Use letters and digits without slash modifiers.
- Recent lookups stay in this browser for 90 days. The theme control cycles between system, dark and light.

## Personal voice test

On the device used for lookups, open [Voice test](https://szun.github.io/voice-to-qrz/?voice-test=1). Tap **Start voice test**, wait for the prompt, speak one call sign, then pause. Use the same speaking style throughout. Keep misheard results and repeat only if interrupted or you misspoke. The first four examples select a microphone threshold and vocabulary. Four new calls check the result. Choose **Save on this device** if offered, then **Back to lookup**. The test never opens QRZ. You can reset your settings on the test page.

See [model comparisons and limitations](docs/speech-models.md).

## Privacy

The default engine runs locally. The browser downloads the model and worker resources on first use. The app stores no audio or transcripts. It sends the chosen call sign to QRZ when navigating. Browser-managed speech is optional if local recognition fails and may send audio to a remote provider. Radio traffic can sound like an operator. See [recognition measurements](docs/recognition.md).

## Local development

Use Node 24, pnpm 12.23.0 and Python 3.10 or newer. The model preparation step downloads the English Vosk model, verifies its SHA-256 and repackages it locally. The generated archive and private audio stay out of Git.

```sh
pnpm install --frozen-lockfile
python3 tools/model.py
pnpm dev
```

Open [the local app](http://localhost:5173/voice-to-qrz/). Microphone access requires localhost or HTTPS. The model can also be prepared from a local ZIP by setting VOSK_ZIP.

## Checks and deployment

```sh
pnpm exec playwright install chromium webkit
pnpm lint
pnpm check
pnpm test:unit --run --coverage
pnpm test:e2e
```

Playwright builds and serves the static app under /voice-to-qrz/. It intercepts QRZ requests. Set QRZ_TEST_WAV to the absolute path of a private WAV containing “Whiskey One Alpha Whiskey” to run the audio-to-URL assertion in addition to model startup. The optional benchmark takes WAV paths while the dev server runs.

The [workflow](.github/workflows/pages.yml) verifies pushes and pull requests. On successful pushes to main it uploads build/ and deploys via GitHub Actions to GitHub Pages. The repository must use Actions as its Pages source. Keep the repository name and Vite base path in sync.

See the [design](docs/superpowers/specs/2026-12-13-voice-to-qrz-design.md) and [implementation plan](docs/superpowers/plans/2026-12-13-voice-to-qrz.md).
