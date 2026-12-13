# Voice to QRZ

Open the page and allow the microphone. Wait for **Listening…** and spell a call sign such as “K four R X”. A fresh browser uses spelled letters. If the browser has saved radio phonetics, say “Kilo four Romeo X-ray”. Pause for one second. One complete, validly formatted call opens QRZ automatically in a new tab on desktop and mobile. If blocked, the app uses the current tab. A misheard letter can still lead to a different valid call. Switch back to the app or use Back after a same-tab lookup. If the browser requires a gesture, tap the screen or use the keyboard to activate “Tap anywhere to begin”.

- **Did you say this?** offers Open QRZ, Edit and Retry. This prompt is reserved for competing call signs in radio phonetics mode.
- **Busted call sign** means the app could not interpret a single usable call or QRZ confirmed the call was missing. The microphone stops. Choose Retry to speak again or Edit to correct the call.
- **Type a call sign** works without speech recognition. Use letters and digits without slash modifiers.
- Recent lookups stay in this browser for 90 days. The theme control cycles between system, dark and light.

## Optional QRZ check

Select **QRZ check** above recent lookups. Enter your own QRZ credentials to connect for this page session. The app sends them directly to QRZ over HTTPS and keeps the session key in memory. Disconnect or reload to clear it. Signing in on the QRZ website alone does not enable this check.

The [QRZ XML service](https://docs.qrz.com/development/xml-spec/) limits free access to testing and troubleshooting. No purchase is required to use the app. Only an explicit missing result for the requested call stops navigation and keeps it out of history. If the check is off, inconclusive, unavailable or takes over 1.8 seconds, the lookup continues automatically.

See [model comparisons and limitations](docs/speech-models.md).

## Privacy

The default engine runs locally. The browser downloads the model and worker resources on first use. The app stores no audio or transcripts. It sends the chosen call sign to QRZ when checking or opening a profile. Browser-managed speech is optional if local recognition fails and may send audio to a remote provider. Radio traffic can sound like an operator. See [recognition measurements](docs/recognition.md).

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
