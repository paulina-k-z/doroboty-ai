# Public release readiness fixes

Source: docs/production-readiness.html (audit on commit 94a8052, 2026-11-29). The product owner approved this repair package on 2026-11-29 before a public "anyone with the link" release. Hosting, the support channel and incident ownership are still open decisions and are out of scope here.

## Scope

| Area                        | Change                                                                                                                                                                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Every route (public + app)  | A persistent prototype strip above the header: educational prototype, fictional offers/companies/people, link to the privacy page (the "do not enter real data" request lives on the privacy page; removed from the strip at the product owner's request on 2026-11-29). |
| `/#/polityka-prywatnosci`   | State the one exception to "nothing leaves the browser": voice dictation uses the browser's speech service (Google in Chrome).                                                                                                                                           |
| Route content and app root  | Render errors show a recovery screen ("Coś poszło nie tak") with reload and home actions instead of a blank page. A route change clears a route-level error. Errors are not sent anywhere.                                                                               |
| docs/RELEASE_SMOKE_CHECK.md | Short post-publication check list for the person who publishes.                                                                                                                                                                                                          |

Design: compose existing host roles only — the light pink #ffe0f7 notice surface with one ink contour (`prototype-notice` treatment), Arial/system sans 13–14px body, underlined ink link with shared hover/focus, Geist Serif H1 and existing Button variants on the recovery screen (C17 empty/recovery anatomy: heading, reason, recovery actions). No new color, font or card family.

## Acceptance criteria

1. The strip is visible without scrolling on `/#/`, `/#/oferty`, an offer page and inside the role workspace, at 1280, 390 and 320px, with no horizontal overflow.
2. It is an `aside` (complementary region) named "Informacja o prototypie"; the skip link stays the first focusable element; the privacy link is keyboard reachable with visible focus.
3. The privacy page mentions dictation and Google processing in Chrome.
4. A thrown render error in a route shows the recovery screen with a focusable heading/actions; navigating to another route recovers; the root fallback works without router context.
5. FEATURES.md documents the strip, recovery screen and privacy text; `./scripts/verify` steps run and actual results are reported.

## Evidence

Run on 2026-11-29, branch `feat/karta-wkladu`, on top of commit cdcc07a (not committed yet).

- Passed: `format:check`, `design-system:check` (67 files), `lint`, `typecheck`, `test` (38 tests), `verify:packet`, `build`.
- Not run: `test:e2e`, including the new "prototype strip" journey in tests/e2e/prototype.spec.ts — Playwright Chromium is not provisioned on this machine and was not installed.
- Manual, production build (`vite preview`, port 3107):
  - Public pages `/#/`, `/#/oferty`, `/#/oferty/ai-product-manager`: strip at the top; its text starts at the logo x (40px at 1280, 18px at 390/320); height 38 / 56 / 75px at 1280 / 390 / 320; no horizontal overflow and no clipped strip children.
  - Fresh load + keyboard: Tab 1 = "Przejdź do treści", Tab 2 = "Jak traktujemy dane" with the shared 2.67px ink outline (offset 4px); Enter opens the privacy page, which shows the dictation paragraph.
  - Role workspace (employer `/#/app/oferty`): first attempt placed the strip under the fixed sidebar (text hidden). Moved it into the content column; now its text aligns with the topbar (268 / 240 / 20 / 20px at 1280 / 850 / 390 / 320), below the mobile header on phones, no overflow.
- Manual, dev server with a temporary throw (removed afterwards; `grep TEMP-VERIFY` empty): route error → recovery screen inside the shell with strip and header; navigating to `/#/oferty` recovers. Root error → standalone recovery screen focused on its H1; "Strona główna" reloads to `/#/` and the app renders normally.
- Not verified: visual comparison against the kit catalog on port 8952 (no reference strip/recovery anatomy exists beyond C17 and the notice role), screen readers, CI.

## Follow-up: problem-report channel (2026-11-29)

The product owner reacts to incidents by e-mail but does not want a private address on the site. Chosen channel: a Google Form owned by the product owner (`src/features/prototype/support.ts`). Linked from the public footer ("Zgłoś problem", new tab), the error recovery screen and the privacy page, which says the form runs on Google Forms and its content is visible to the owner. The form opened publicly without sign-in when checked (title "DoRoboty.ai - zgłoś problem z prototypem"); its settings (e-mail collection, notifications) were recommended but not verified by the agent.
