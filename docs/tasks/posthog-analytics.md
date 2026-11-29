# PostHog product analytics on production

## Intent and acceptance

Connect the deployed app (https://doroboty-ai-candidate-project-contribution.vercel.app) to the product owner's PostHog Cloud EU project ("Default project", org PK) so a page visit and a click are visible in PostHog. Follow the earlier privacy decision: cookieless collection, anonymous only, no session replay, no free text in events.

- Production builds on non-local hosts initialise `posthog-js`; development builds and local/test hosts (including Playwright journeys on 127.0.0.1) send nothing.
- `$pageview` (initial and on hash-route history changes), `$pageleave`, and `$autocapture` clicks on links and buttons only (course goal: see a page visit and a click from the production URL in PostHog). Input values are never captured; change/submit autocapture is excluded.
- Private areas are excluded from click capture with PostHog's `ph-no-capture` class: main content of `/app/*` (profile, CV, applications, notes, candidates, settings/import), `/auth/*` (persona names) and `/aplikuj/*` (application form), plus the workspace person name and top-bar name link. Public navigation and pages stay capturable.
- Test button for a click: homepage „Zobacz oferty”.
- PostHog project setting checked 2026-11-29: autocapture not opted out (on), session recording off, heatmaps unset.
- In-memory persistence; replay, heatmaps, dead clicks, surveys and flags disabled.
- FEATURES.md gains SYS-12; SYS-03 (`/api/analytics` removed) stays true.
- Acceptance: `./scripts/verify` passes and, after deploy, a pageview from the production URL appears in PostHog.

## Validation

- Added `posthog-js` 1.455.4 (exact), `src/lib/analytics.ts` (init + `shouldTrack` host gate) called from `src/main.tsx`, and `src/lib/analytics.test.ts`.
- Privacy page (PUB-09) now discloses anonymous cookieless PostHog EU pageviews on the published version.
- `./scripts/verify` passed under Node 24: formatting, kit check, lint, types, 43 unit tests, packet, build and 39 Chromium journeys (re-run after click capture and private-area exclusion), including the existing "no external requests" journeys (confirms local runs send nothing).
- Not yet verified: events from the production URL. Needs a deploy of this branch; PostHog project showed `ingested_event: false` before the change.

## Release and production check (2026-11-29)

- Published commit `8e09731` with `vercel deploy --prebuilt --prod` per docs/RELEASE.md: deployment `dpl_9WXqg2Xd7eeDf8Ro3QoEcvxpdhVn` (Ready, production), aliased to the production address. The served bundle contains the PostHog token.
- On the production address: opened `/#/` and clicked „Zobacz oferty”. The browser sent two batches to `https://eu.i.posthog.com/e/`.
- PostHog "Default project" (HogQL over the last hour) shows `$pageview` at `/#/` (17:23:52 UTC) and `$autocapture` click with `$el_text` „Zobacz oferty” (17:23:56 UTC).
- Not checked: the private-area exclusion on production (covered by the local browser journey only); RELEASE_SMOKE_CHECK.md walk-through.

## Session recording (2026-11-29)

Requested by the product owner after the first release (supersedes the earlier "no session replay" decision).

- `session_recording` with `maskAllInputs: true` and `blockClass: "ph-no-capture"`: the private areas already excluded from click capture appear as blank placeholders; console logs and performance/network capture are off (the project default `capture_performance_opt_in: true` is overridden in code). Removed `advanced_disable_flags`, which would also block the remote config that starts recordings.
- PostHog project: session recording switched on, authorized domain limited to the production address.
- Privacy page (PUB-09) and SYS-12 describe recordings.
- Found in production events: two clicks on „Zamknij podgląd” inside a `/app` preview dialog were captured (no text, no persona data) because Base UI dialogs render in a portal outside `<main>`. Fixed before enabling recordings: `usePrivateAreaClass()` adds `ph-no-capture` to Dialog, AlertDialog and Select popups on private routes; the browser journey asserts it on the settings reset dialog.
- `./scripts/verify` passed: 43 unit tests, 39 Chromium journeys.
- Published commit `41a31e8`: deployment `dpl_FK26vd4gT2Je99kxgcuDZcB92EDw` (Ready, production). On the production address the browser loaded `posthog-recorder.js` and sent recording batches to `/s/`. PostHog lists recording `01a22861-6b70-7b1e-a098-59a55702bb2f` (17:36:43 UTC, 20 s, 1 click, start URL `/#/`). Not checked by eye: that the `/auth` part of that recording shows a blank placeholder.
