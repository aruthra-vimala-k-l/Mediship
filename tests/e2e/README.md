Browser end-to-end checks (Playwright, run against a local web export).

```bash
EXPO_PUBLIC_BACKEND=local EXPO_PUBLIC_DEMO_PHARMACY=off npx expo export --platform web --output-dir /tmp/dist
python3 tests/e2e/spa.py /tmp/dist 8101 &          # serves the SPA with route fallback
node tests/e2e/rx-order.js                          # prescription order: gating, consent, accept, pay, collect
node tests/e2e/otc-delivery.js                      # OTC order with delivery
node tests/e2e/edge-cases.js                        # Rx reject, back-to-cancel, duplicate custom names
```
Needs `playwright` installed. Each script opens a customer page and a pharmacy page in one browser context (they sync through the local backend), prints PASS/FAIL lines and exits non-zero on any failure or page error.

Two more flows need their own builds (comments at the top of each script give the exact commands):
- `pharmacy-onboarding.js`: pharmacy variant with `EXPO_PUBLIC_PHARMACY_GATE=1`: register, reject, resubmit, approve.
- `sim-pharmacies.js`: demo mode with the six simulated pharmacies on (do not set `EXPO_PUBLIC_DEMO_PHARMACY=off`).
Set `NODE_PATH=$(npm root -g)` if Playwright is installed globally.
