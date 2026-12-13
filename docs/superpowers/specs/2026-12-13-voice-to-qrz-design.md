# Voice to QRZ

Design for review · December 13, 2026

Sam’s father opens a bookmark, says one amateur radio call sign in English, and sees the corresponding QRZ profile. The normal path requires no action after opening the bookmark and granting any browser permissions. The app runs on his computers and iPhone using their built-in microphones, often near audible radio traffic.

## The lookup decision

**Only an uncertain but usable voice result asks for confirmation.** Keep the question inline in the live display. There is no confirmation page, countdown, or extra tap for a clear result.

| Input or event                                                     | What the operator sees                                           | Navigation                                                     |
| ------------------------------------------------------------------ | ---------------------------------------------------------------- | -------------------------------------------------------------- |
| Partial speech                                                     | The call sign forming beside an animated audio level             | Never navigate on a partial result                             |
| One clear, plausible call sign after one second of silence         | The completed call sign                                          | Open QRZ immediately, once                                     |
| One plausible candidate with uncertain recognition                 | “Did you say this?” with the candidate, Open QRZ, Edit and Retry | Wait for an explicit choice. Never accept on timeout           |
| Unusable speech, conflicting speakers or multiple call signs       | Red “Busted call sign” with a reason, Retry and Edit             | Stay here. Resume listening after a short delay unless editing |
| Valid manual submission, corrected submission or history selection | The chosen call sign                                             | Open QRZ immediately, once                                     |
| Invalid typed entry                                                | “Busted call sign” with the editable input preserved             | Stay in the editor                                             |
| Browser or network failure                                         | Specific recovery instructions and manual entry                  | Never classify a technical failure as a bad call sign          |

Pause recognition while reviewing or editing. Retry discards the candidate and listens again. Canceling an utterance discards it without recording a lookup. Ignore callbacks from canceled or completed attempts. Returning from QRZ shows the last call sign and resumes listening without replaying the previous result.

## Layout C

Place the large call sign and listening status on the left and a collapsible recent lookup list on the right. Stack history below the live display on iPhone. Keep history expanded initially. Use a monochrome palette, high contrast, large touch targets, visible keyboard focus, reduced motion support and text alongside any color cue. Announce status changes without reading every interim character. Follow the system theme and remember a manual override.

There is no microphone button, space bar shortcut, wake word, audible feedback or welcome screen. Attempt capture on visible page load. If the browser requires a gesture, show “Tap anywhere to begin” with keyboard access. Respect permission denial and offer manual entry. Stop capture when hidden or leaving. Keep waiting for speech without an application timeout while visible.

## Recognition and interpretation

Use a local-first hybrid. The capture module supplies audio and speech boundaries. A worker runs a local recognition engine and returns interim and final hypotheses. Target a cached model download below 50 MB. If local recognition cannot run, offer browser-managed recognition with explicit opt-in explaining that audio may be processed remotely. Manual entry remains available throughout. Store no audio or transcripts and collect no analytics.

Compare a phonetic vocabulary with unrestricted English on the same audio. Vosk small English is the first candidate. Initial synthetic trials showed that a restricted vocabulary improved standard phonetics but missed unconventional words. Both modes made errors with competing speech. Benchmark on real devices before selecting an engine or confidence threshold. Prefer foreground speech and suppress likely background-only traffic. Speaker identity cannot be guaranteed.

The interpreter strips known conversational introductions and endings, then handles individual letters, standard and alternative phonetics, spoken numbers, grouped digits and common transcription errors. Use the first letter of unfamiliar words within the candidate. “Oh” means O and “zero” means 0. For example, “Please look up Washington One Apple Banana Charlie” yields W1ABC. “Correction” or “start over” discards the partial request and prompts a complete repeat.

Validate plausible international structures, including digit-leading prefixes. Exclude slash modifiers and multiple call signs. A plausible structure alone cannot establish confidence. Automatic navigation requires one stable, complete candidate with reliable recognition evidence and no unresolved conflict. Route ambiguous interpretations to review. Calibrate that decision against held-out samples and measure false redirects separately.

## QRZ and history

Construct only `https://www.qrz.com/db/{CALLSIGN}` from validated uppercase ASCII letters and digits. Stop capture and navigate in the same tab. If navigation cannot be initiated, attempt a new tab, then offer a normal Open QRZ link if blocked. Never launch duplicate tabs on a timer.

QRZ handles its own login. Profile framing is blocked and the app cannot inspect a cross-origin destination. Both valid and missing lookups returned HTTP 200 during investigation. Only show “Busted call sign” for a missing profile if an authorized service can explicitly establish absence. The static release leaves that case to QRZ. No credentials, paid services or scraping.

Keep only the call sign and most recent lookup time per distinct lookup in local browser storage for 90 days. Record navigation attempts rather than claiming a profile exists. Refresh the timestamp on repeated lookups, sort newest first and prune expired entries before display. If storage fails, keep lookups usable in memory.

## Delivery and verification

Use SvelteKit, Svelte 5, TypeScript in strict mode, Vite, Tailwind CSS, adapter-static and pnpm. Serve under the GitHub Pages repository path. No backend, app login, PWA or separate deployment service. GitHub Actions checks formatting with Prettier, ESLint, types, tests, the static build and browser behavior on pull requests and pushes. Only successful main builds deploy.

Use red-green-refactor increments and review each runnable milestone. Test these public behaviors.

- Vitest exercises parsing and normalization with 100% branch coverage and validation and navigation decisions with at least 95% coverage. Include ambiguous, invalid, duplicate, canceled and stale recognition events.
- Svelte Testing Library checks every decision-table row, keyboard access, theme switching, history expiry, deduplication and editing during automatic retry.
- Playwright simulates speech and intercepts navigation. Assert one direct lookup for clear speech without any confirmation appearing, zero navigation before a decision for uncertain speech, and no automatic lookup on errors. Cover permission denial, blocked navigation and return from QRZ.
- Verify real capture on Chrome for macOS, Chrome and Edge for Windows, and Safari and Chrome on an iOS 26 iPhone. Use consented speech samples outside the public repository. Test quiet speech, foreground speech with radio traffic and radio-only audio separately.
- Target at least 95% exact recognition on quiet standard phonetic samples and under two seconds from speech ending to navigation initiation, including silence detection. Report misses, confirmations, incorrect automatic redirects and latency separately. Synthetic tests cannot establish these targets.
