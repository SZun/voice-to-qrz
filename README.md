# Voice to QRZ

The first milestone supports typed call signs. Voice recognition and recent lookups are planned.

Use Node 24 and pnpm 12.23.0. Run `pnpm install --frozen-lockfile`, then `pnpm dev` and open [the lookup page](http://localhost:5173/voice-to-qrz/).

Enter `W1AW/P` to check that the error preserves your input. Change it to `W1AW` and press Enter to open QRZ in the same tab. Local validation checks plausible syntax only.

## Verification

Run `pnpm exec playwright install chromium` once. Then run the following checks.

```sh
pnpm lint
pnpm check
pnpm test:unit --run
pnpm build
pnpm test:e2e
```

The browser test builds and serves the static site at the GitHub Pages path. It intercepts QRZ requests locally.
