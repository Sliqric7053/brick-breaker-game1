# Playground interface candidate

This candidate targets the existing publishing branch; the default/development branch is not synchronized automatically. No release or hosting change is part of this PR.

The primary app is independent of AI. The optional helper uses the browser's native on-device Prompt API; no cloud inference, third-party model adapter or telemetry. Model preparation only starts after a user action, can be cancelled, and is not guaranteed on every browser/device. The focus plan uses only the typed goal and plan duration; game coaches receive only the displayed-session totals for the relevant game, not a live answer or control permissions.

`node --test test/local-ai.test.cjs` covers the adapter using a fake native API. For a browser smoke, make Playwright available on Node's module path and use `APP=brick-breaker-game1 BROWSER_EXECUTABLE=/path/to/chromium node test/redesign-smoke.cjs`. Its mock model is test-only. It does not establish support or inference on a stock browser. Browser mock verification uses an isolated controlled end state for Brick replay; it is not a speed or level-completion claim.
