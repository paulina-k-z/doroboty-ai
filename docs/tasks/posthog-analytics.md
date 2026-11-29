# PostHog product analytics on production

## Intent and acceptance

Connect the deployed app (https://doroboty-ai-candidate-project-contribution.vercel.app) to the product owner's PostHog Cloud EU project ("Default project", org PK) so a page visit and a click are visible in PostHog. Follow the earlier privacy decision: cookieless collection, anonymous only, no session replay, no free text in events.

- Production builds on non-local hosts initialise `posthog-js`; development builds and local/test hosts (including Playwright journeys on 127.0.0.1) send nothing.
- `$pageview` (initial and on hash-route history changes), `$pageleave`, and `$autocapture` clicks on links and buttons only (course goal: see a page visit and a click from the production URL in PostHog). Input values are never captured; change/submit autocapture is excluded.
- In-memory persistence; replay, heatmaps, dead clicks, surveys and flags disabled.
- FEATURES.md gains SYS-12; SYS-03 (`/api/analytics` removed) stays true.
- Acceptance: `./scripts/verify` passes and, after deploy, a pageview from the production URL appears in PostHog.

## Validation

- Added `posthog-js` 1.455.4 (exact), `src/lib/analytics.ts` (init + `shouldTrack` host gate) called from `src/main.tsx`, and `src/lib/analytics.test.ts`.
- Privacy page (PUB-09) now discloses anonymous cookieless PostHog EU pageviews on the published version.
- `./scripts/verify` passed under Node 24: formatting, kit check, lint, types, 41 unit tests, packet, build and 38 Chromium journeys (re-run after enabling click capture), including the existing "no external requests" journeys (confirms local runs send nothing).
- Not yet verified: events from the production URL. Needs a deploy of this branch; PostHog project showed `ingested_event: false` before the change.
