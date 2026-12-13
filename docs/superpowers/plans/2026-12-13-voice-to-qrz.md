# Voice to QRZ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task in this session. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Open the right QRZ profile hands-free from one spoken English call sign and ask for confirmation only when recognition is uncertain.

**Architecture:** A static SvelteKit page owns the visible state. A pure interpreter and decision function separate speech evidence from browser effects. Local recognition runs in a worker and browser-managed recognition requires opt-in.

**Tech Stack:** SvelteKit, Svelte 5, strict TypeScript, Vite, Tailwind CSS, adapter-static, pnpm, Vitest, Svelte Testing Library, Playwright, ESLint, Prettier, GitHub Actions and GitHub Pages.

**Spec:** [Approved design](../specs/2026-12-13-voice-to-qrz-design.md) and [glossary](../../../GLOSSARY.md)

## Implementation record

The local implementation covers all nine tasks. The operator deferred hands-on review until after the full suite. The sequence below records the original plan. The code and [measurement report](../../recognition.md) are authoritative for the implemented interfaces and verification status.

- Tasks 1–3 provide typed lookup, previewCall, interpret, validate and the pure decision function.
- Tasks 4–6 use the worker built into vosk-browser, two streaming decoders, a static AudioWorklet, a cancellable session and opt-in browser fallback. The implementation uses listen(signal, sink) and createAttempt(stop, deliver) to make cleanup explicit. Use tools/benchmark.mjs and tools/replay.mjs to compare recordings.
- Tasks 7–8 provide responsive history, manual editing, theme preferences and the complete browser flow. Component tests live in src/lib/ui/Lookup.svelte.test.ts. The manual form and mode type have their own files.
- Task 9 builds the repository-path site and defines the Actions deployment. A verified local build is separate from a published release. Physical devices and real operator accuracy remain separate acceptance checks.

## Global Constraints

- Keep a single responsive page with layout C. No microphone button, space bar shortcut, welcome page, wake word, sound or confirmation page.
- Never navigate on interim speech. One second of silence ends speech. No waiting timeout before speech.
- Automatic lookup requires a stable, reliable, complete and unambiguous candidate. Never infer certainty from syntax alone.
- Use “Did you say this?” inline only for uncertain speech. Use red “Busted call sign” for unusable input. Technical failures get specific recovery text.
- Use only validated ASCII call signs and the fixed QRZ destination. No profile scraping, credentials, API subscriptions, backend, app login, PWA, analytics or retained audio or transcripts.
- Store only distinct calls and their latest lookup times for 90 days, plus a theme override. Keep recordings and private fixtures outside Git.
- Target a cached model download below 50 MB, at least 95% exact recognition on quiet standard phonetics and under two seconds from end of speech to navigation including silence.
- Test Chrome on macOS, Chrome and Edge on Windows, and Safari and Chrome on an iOS 26 iPhone with built-in microphones.

---

## Work sequence and interfaces

First make the destination safe and manually usable. Next measure local recognition before committing to a model. Keep the manual path working through every voice milestone. Use the following ownership map.

| Path under src                                        | Responsibility                                                 |
| ----------------------------------------------------- | -------------------------------------------------------------- |
| lib/callsign/validate.ts                              | Validate a single typed or decoded identifier                  |
| lib/callsign/interpret.ts                             | Normalize English speech into a candidate or a reason to retry |
| lib/lookup/decision.ts                                | Decide whether to wait, ask, retry or navigate                 |
| lib/lookup/navigate.ts                                | Fixed QRZ URL and browser fallback order                       |
| lib/lookup/history.ts                                 | Local history expiry and deduplication                         |
| lib/voice/capture.ts                                  | Audio lifetime, levels and silence                             |
| lib/voice/local.ts and lib/voice/recognizer.worker.ts | Fetch cached model and decode speech                           |
| lib/voice/browser.ts                                  | Opt-in alternate decoder                                       |
| lib/voice/session.ts                                  | Own attempts, cleanup and one-shot decisions                   |
| lib/ui/Lookup.svelte and lib/ui/History.svelte        | Accessible display, correction and recent calls                |
| routes/+page.svelte                                   | Compose browser dependencies after mount                       |
| routes/+layout.ts and routes/+layout.svelte           | Static prerender and global styles                             |

## Execution rules

For each example, use Vitest with strict assertions unless marked Playwright. Keep each failing example separate. Verify a behavioral failure after imports resolve, then implement only that case and rerun. Repeat for every listed regression before refactoring. Code blocks show the critical contract for each increment. Run commands from the project root. Review the staged diff before each authorized checkpoint, stage only that task's files, and never push or merge automatically.

At the end of each runnable milestone, share the preview, steps and results and wait for hands-on feedback before starting the next feature. Run the implementation review inline per the user's single-model preference. Treat a missing real device or unmeasured recognition quality as unverified.

### Task 1 — Manual QRZ lookup

**Files** Create package.json, pnpm-lock.yaml, tsconfig.json, vite.config.ts, src/app.html, src/routes/+layout.{ts,svelte}, src/routes/+page.svelte, src/lib/callsign/validate.ts, src/lib/lookup/navigate.ts, src/lib/ui/Lookup.svelte, src/routes/layout.css, eslint.config.js, prettier.config.js, playwright.config.ts and README.md. Extend .gitignore. Test in `src/lib/callsign/validate.test.ts`.

**Interfaces** Typed string → validate(raw: string): string | null → profileUrl(raw: string): string | null.

Bootstrap minimal SvelteKit with pnpm, static adapter, prerender, Tailwind, ESLint and Prettier. Start with an empty validator. Accept trimmed ASCII letters and digits with a prefix, district numeral and suffix. Test 3DA0ABC, 9A1ABC, K12AB, blanks, Unicode, slashes, query strings and two calls. Add e2e/manual.test.ts with Playwright routing https://www.qrz.com/** to a stub. Check invalid input remains editable and valid submission navigates once without review. Verify build under /voice-to-qrz/.

- [x] Write the first failing example in a test block.

```ts
expect(profileUrl(' w1aw ')).toBe('https://www.qrz.com/db/W1AW');
```

- [x] Run `pnpm exec vitest run src/lib/callsign/validate.test.ts` and verify the expected URL is missing.
- [x] Implement the smallest passing change. Use this core logic as the starting point.

```ts
export function profileUrl(raw: string): string | null {
	const call = validate(raw);
	return call ? `https://www.qrz.com/db/${call}` : null;
}
```

- [x] Rerun `pnpm exec vitest run src/lib/callsign/validate.test.ts` and require a pass.
- [x] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [x] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [x] Review `git diff --cached --check` and checkpoint as `feat: open a validated typed call sign on QRZ` when authorized.

### Task 2 — Interpret spoken English

**Files** Create src/lib/callsign/interpret.ts. Test in `src/lib/callsign/interpret.test.ts`.

**Interfaces** interpret(text: string): string | null consumes validate. A null result requests a repeat.

Strip only anchored conversational phrases. Test “double u”, “x-ray”, digit groups, mixed phonetics, natural endings, O versus zero, two embedded calls, slash, correction and start over. Reject multiple candidates before collapsing tokens. Add branch thresholds in vite.config.ts.

- [ ] Write the first failing example in a test block.

```ts
expect(interpret('Please look up Washington One Apple Banana Charlie')).toBe('W1ABC');
```

- [ ] Run `pnpm exec vitest run src/lib/callsign/interpret.test.ts` and verify the expected call sign is missing.
- [ ] Implement the smallest passing change. Use this core logic as the starting point.

```ts
const digitOrLetter: Record<string, string> = {
	oh: 'O',
	zero: '0',
	one: '1',
	won: '1',
	two: '2',
	too: '2',
	four: '4',
	for: '4',
	eight: '8',
	ate: '8',
	niner: '9'
};
const symbol = (word: string) => digitOrLetter[word] ?? word.charAt(0).toUpperCase();
```

- [ ] Rerun `pnpm exec vitest run src/lib/callsign/interpret.test.ts` and require a pass.
- [ ] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [ ] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [ ] Review `git diff --cached --check` and checkpoint as `feat: interpret one spoken English call sign` when authorized.

### Task 3 — Choose when to open QRZ

**Files** Create src/lib/lookup/decision.ts. Test in `src/lib/lookup/decision.test.ts`.

**Interfaces** decide(e: Evidence): "wait" | "retry" | "review" | "open" consumes nullable interpreted call.

Exercise all four outcomes including absent confidence, conflicting speakers and an interim valid-looking call. Only pass validated calls. Require 100% branch coverage on interpretation and normalization and 95% on validation and navigation decisions.

- [ ] Write the first failing example in a test block.

```ts
expect(decide({ call: 'W1AW', final: true, stable: true, reliable: true, conflict: false })).toBe(
	'open'
);
```

- [ ] Run `pnpm exec vitest run src/lib/lookup/decision.test.ts` and verify the expected open decision is missing.
- [ ] Implement the smallest passing change. Use this core logic as the starting point.

```ts
export type Evidence = {
	call: string | null;
	final: boolean;
	stable: boolean;
	reliable: boolean;
	conflict: boolean;
};
export function decide(e: Evidence) {
	if (!e.final) return 'wait';
	if (!e.call || e.conflict) return 'retry';
	return e.stable && e.reliable ? 'open' : 'review';
}
```

- [ ] Rerun `pnpm exec vitest run src/lib/lookup/decision.test.ts` and require a pass.
- [ ] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [ ] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [ ] Review `git diff --cached --check` and checkpoint as `feat: restrict confirmation to uncertain voice candidates` when authorized.

### Task 4 — Measure local decoding

**Files** Create src/lib/voice/local.ts, src/lib/voice/recognizer.worker.ts, tools/benchmark.ts and docs/recognition.md. Test in `src/lib/voice/local.test.ts`.

**Interfaces** decode(samples: Float32Array, mode: "english" | "phonetic"): Promise<string> returns the final transcript. Stream partials separately.

Measure Vosk small English first. Use a browser worker with 16 kHz mono samples and separate vocabulary settings. Test failed loading, cached reload, malformed messages and worker cleanup. Compare both modes on identical private samples with known labels. Record transfer size, memory, decoding latency, exact hits, misses, reviews and false redirects by condition. Fit on development data only. Require held-out device evidence before enabling automatic recognition for a model. Keep the manual page independent of model loading.

- [ ] Write the first failing example in a test block.

```ts
await expect(decode(new Float32Array(), 'english')).rejects.toThrow('No audio');
```

- [ ] Run `pnpm exec vitest run src/lib/voice/local.test.ts` and verify the expected rejection is missing.
- [ ] Implement the smallest passing change. Use this core logic as the starting point.

```ts
if (!samples.length) throw new Error('No audio');
worker.postMessage({ samples, mode });
```

- [ ] Rerun `pnpm exec vitest run src/lib/voice/local.test.ts` and require a pass.
- [ ] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [ ] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [ ] Review `git diff --cached --check` and checkpoint as `feat: evaluate local recognition in a browser worker` when authorized.

### Task 5 — Capture and silence

**Files** Create src/lib/voice/capture.ts. Test in `src/lib/voice/capture.test.ts`.

**Interfaces** watchSilence(finish: () => void): (speaking: boolean) => void receives voice activity. startCapture(stream: MediaStream, finish: () => void): () => void supplies cleanup.

Add tests for silence before speech, repeated silent frames, resumed speech, track stop and cancel during delay. Connect Web Audio levels and resampled mono frames to decoding. Cancel pending timers on disposal. Verify no audio remains in storage.

- [ ] Write the first failing example in a test block.

```ts
vi.useFakeTimers();
const finish = vi.fn();
const activity = watchSilence(finish);
activity(true);
activity(false);
vi.advanceTimersByTime(999);
expect(finish).not.toHaveBeenCalled();
vi.advanceTimersByTime(1);
expect(finish).toHaveBeenCalledOnce();
```

- [ ] Run `pnpm exec vitest run src/lib/voice/capture.test.ts` and verify the expected silence callback is missing.
- [ ] Implement the smallest passing change. Use this core logic as the starting point.

```ts
let heard = false,
	timer: ReturnType<typeof setTimeout> | undefined;
return (speech: boolean) => {
	if (speech) {
		heard = true;
		clearTimeout(timer);
		timer = undefined;
	} else if (heard && timer === undefined) {
		timer = setTimeout(() => {
			heard = false;
			timer = undefined;
			finish();
		}, 1000);
	}
};
```

- [ ] Rerun `pnpm exec vitest run src/lib/voice/capture.test.ts` and require a pass.
- [ ] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [ ] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [ ] Review `git diff --cached --check` and checkpoint as `feat: finish capture after one second of silence` when authorized.

### Task 6 — Session and fallback

**Files** Create src/lib/voice/session.ts and src/lib/voice/browser.ts. Extend src/lib/lookup/navigate.ts and src/routes/+page.svelte. Test in `src/lib/voice/session.test.ts`.

**Interfaces** createAttempt(open:(call:string)=>void): {accept:(e:Evidence)=>void,cancel:()=>void} consumes decide.

Test duplicate final events, stale callbacks, pagehide, pageshow, denied access and interrupted startup. Stop capture before navigating. Try location.assign, then a new tab only on synchronous failure, then a normal link on blocking. No timer fallback. Offer browser recognition only after explicit remote-processing consent. Test refusal and unsupported browsers.

- [ ] Write the first failing example in a test block.

```ts
const open = vi.fn();
const attempt = createAttempt(open);
attempt.cancel();
attempt.accept({ call: 'K5DEF', final: true, stable: true, reliable: true, conflict: false });
expect(open).not.toHaveBeenCalled();
```

- [ ] Run `pnpm exec vitest run src/lib/voice/session.test.ts` and verify the expected cancellation is missing.
- [ ] Implement the smallest passing change. Use this core logic as the starting point.

```ts
let active = true;
return {
	cancel() {
		active = false;
	},
	accept(e: Evidence) {
		if (active && decide(e) === 'open' && e.call) {
			active = false;
			open(e.call);
		}
	}
};
```

- [ ] Rerun `pnpm exec vitest run src/lib/voice/session.test.ts` and require a pass.
- [ ] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [ ] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [ ] Review `git diff --cached --check` and checkpoint as `feat: manage a single active voice lookup` when authorized.

### Task 7 — Layout C and history

**Files** Create src/lib/lookup/history.ts and src/lib/ui/History.svelte. Update src/lib/ui/Lookup.svelte, src/routes/layout.css and src/routes/+page.svelte. Test in `src/lib/lookup/history.test.ts`.

**Interfaces** recent(rows: Entry[], now: number): Entry[] consumes Entry = {call:string, at:number}.

Test exact expiry, corrupt storage, denied storage and repeated history selection. Keep the newest time. Use expanded details on the right and stack below on mobile. Test system theme and remembered override, keyboard use, reduced motion, red textual errors and live announcements limited to status changes.

- [ ] Write the first failing example in a test block.

```ts
expect(
	recent(
		[
			{ call: 'W1AW', at: 1 },
			{ call: 'W1AW', at: 2 }
		],
		3
	)
).toEqual([{ call: 'W1AW', at: 2 }]);
```

- [ ] Run `pnpm exec vitest run src/lib/lookup/history.test.ts` and verify the expected single recent entry is missing.
- [ ] Implement the smallest passing change. Use this core logic as the starting point.

```ts
const fresh = rows.filter((r) => r.at > now - 90 * 86400000).sort((a, b) => b.at - a.at);
return fresh.filter((r, i) => fresh.findIndex((x) => x.call === r.call) === i);
```

- [ ] Rerun `pnpm exec vitest run src/lib/lookup/history.test.ts` and require a pass.
- [ ] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [ ] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [ ] Review `git diff --cached --check` and checkpoint as `feat: show accessible recent lookups alongside live speech` when authorized.

### Task 8 — Exercise the complete flow

**Files** Create src/lib/ui/Lookup.svelte.test.ts and e2e/voice.test.ts. Update src/lib/ui/Lookup.svelte and src/routes/+page.svelte. Test in `src/lib/ui/Lookup.svelte.test.ts`.

**Interfaces** Lookup consumes the decision string and display call. Retry starts a fresh attempt. Edit suspends listening.

Use Svelte Testing Library for every decision-table row. Inject simulated recognition through Playwright fixtures only. Observe the DOM throughout the clear path to detect even transient confirmation. Count intercepted QRZ requests. Assert one for clear and zero until confirmation for uncertain. Cover gesture-only startup, permission failure, preservation of typed errors, editing during retry, canceled utterances, background conflict, blocked tabs and return without replay.

- [ ] Write the first failing example in a test block.

```ts
render(Lookup, { props: { decision: 'review', call: 'K5DEF' } });
expect(screen.getByText('Did you say this?')).toBeVisible();
```

- [ ] Run `pnpm exec vitest run src/lib/ui/Lookup.svelte.test.ts` and verify the expected inline prompt is missing.
- [ ] Implement the smallest passing change. Use this core logic as the starting point.

```svelte
{#if decision === 'review'}<p>Did you say this?</p>{/if}
```

- [ ] Rerun `pnpm exec vitest run src/lib/ui/Lookup.svelte.test.ts` and require a pass.
- [ ] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [ ] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [ ] Review `git diff --cached --check` and checkpoint as `test: verify hands-free navigation and inline recovery` when authorized.

### Task 9 — Publish verified builds

**Files** Create .github/workflows/pages.yml and update README.md. Test in `e2e/pages.test.ts`.

**Interfaces** Static build/ artifact served under /voice-to-qrz/ consumes passing checks.

Serve the built project at the repository path for the test. Verify worker and model URLs. Pin Node and pnpm. Run checks on PRs and pushes. Grant pages and id-token write only to deploy after successful main pushes, upload build with upload-pages-artifact and publish with deploy-pages. Check all device targets with private consented recordings before claiming performance. Record results and limitations. Do not push or deploy manually without authorization.

- [ ] Write the first failing example in a test block.

```ts
await page.goto('/voice-to-qrz/');
await expect(page.getByText('Voice to QRZ', { exact: true })).toBeVisible();
```

- [ ] Run `pnpm exec playwright test e2e/pages.test.ts` and verify the expected built page is missing.
- [ ] Implement the smallest passing change. Use this core logic as the starting point.

```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm exec playwright install --with-deps chromium
- run: pnpm lint && pnpm check && pnpm test:unit --run --coverage
- run: pnpm build && pnpm exec playwright test
```

- [ ] Rerun `pnpm exec playwright test e2e/pages.test.ts` and require a pass.
- [ ] Repeat the red and green cycle for each case listed above. Review and refactor with passing tests.
- [ ] Run `pnpm lint && pnpm check && pnpm test:unit --run && pnpm build && pnpm exec playwright test`. Demonstrate the result with `pnpm dev`.
- [ ] Review `git diff --cached --check` and checkpoint as `ci: gate GitHub Pages deployment on verified builds` when authorized.
