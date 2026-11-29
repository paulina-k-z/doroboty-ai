# Contribution card ("Karta wkładu") usability-test prototype

Source plan: `super-brain/3-Projects/doroboty-ai/prototypes/karta-wkladu/plan.md` (agreed 20–21.11.2026, outside this repository). Decisions confirmed with the product owner on 2026-11-21:

- Placement: a new employer screening area (`/#/app/przesiew`) with a separate fictional dataset; the existing `/#/app/kandydaci` flow stays unchanged.
- Implementation note (2026-11-29): the main scenario schema in `src/features/prototype/model.ts` did gain optional fields (offer `screening`, person `projects`, application `contribution`/`projectId`/`offerAnswers`) and `migrateLegacy`, which fills absent fields from the seed for older saves and imports.
- Data: 20 synthetic applications (2 Apply offers × 10) rewritten from Apply rows of the case `applications.csv`; invented names; hidden technical decision based on `post_interview_decision`. Prepared by an agent, to be reviewed by the product owner before testing.
- Facilitator screen for the operator role: assign which offer uses the card and which offer goes first, reset between participants, results.
- Criterion labels are presented as "Ocena AI" with a short "AI może się mylić — sprawdź cytat" hint, without a simulation disclaimer. The labels are prepared in advance; no model runs.

## Scope

| Route                                   | Role     | Behavior                                                                                                        |
| --------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------- |
| `/#/app/przesiew`                       | employer | Two test offers in the facilitator-defined order, progress per offer.                                           |
| `/#/app/przesiew/:jobId`                | employer | Today's view (answer excerpt, Match Score, search) or card view (criteria labels, filters, sort, compare pick). |
| `/#/app/przesiew/:jobId/porownanie`     | employer | Card view only: table of 2–5 selected candidates (`?ids=`).                                                     |
| `/#/app/przesiew/:jobId/:applicationId` | employer | Today's view: answer, portfolio, Match Score. Card view: criteria, quotes, interview questions, project card.   |
| `/#/app/case/karta-wkladu`              | operator | Setup (card offer, first offer), reset with confirmation, results and JSON download.                            |

Statuses Do rozmowy / Może / Odrzuć (`invite / hold / reject`) are set in list, comparison and details. Filters, sort and selection live in the hash URL so they survive opening details and returning. Session state uses its own versioned localStorage key (`doroboty.karta-wkladu.v1`), validated by Zod, with in-memory fallback. Only counters and timestamps are recorded (no free text).

## Acceptance criteria

1. Recruiter can, without help: open the legend, filter or sort by a criterion, select 2–5 candidates and compare them in a table, open the quote behind any label, see the interview question for an unmet criterion, set a status for all 10 candidates and finish the review.
2. No total score or criteria sum is shown anywhere; date sort is default.
3. Today's view shows only answer text, portfolio and Match Score (no card data).
4. Hidden technical decision and candidate kind appear only on the operator screen.
5. Facilitator can switch the card offer and the first offer, reset the session after confirmation and read hits (of 3), invited traps, time and used features per offer.
6. Poster People host recipes: outlined surfaces, Geist Serif headings, pink primary, ink selected state, facts noninteractive; desktop 1280 / mobile 390 / 320 without page overflow; keyboard access to labels, dialogs and status toggles.
7. `./scripts/verify` passes; FEATURES.md documents the new behavior.

## Evidence

Run on 2026-11-21, branch `feat/karta-wkladu`, not committed.

- Passed: `npm run lint`, `npm run typecheck`, `npm test` (32 tests, including 5 for the dataset/filter/sort/results model), `npm run build`, `npx prettier --check` on all changed files.
- Not run: `tests/e2e/contribution-card.spec.ts` (written; Playwright Chromium is not provisioned on this machine and was not installed automatically).
- Pre-existing, unrelated to this change: `format:check`, `design-system:check` and `verify:packet` fail on this Windows checkout because `core.autocrlf=true` produces CRLF files (kit hashes and the baseline CSV differ only by line endings). `git status` shows no change under docs/design-system, public or scripts.
- Manual check in the in-app browser (dev server, pane hidden, so no screenshots): label preview dialog is named, marks the exact quote and returns focus on Escape; URL filter `usage_check=met` + `sort=failure` gives 3 results with met-first ordering; 10 statuses enable "Zakończ przegląd"; 3 selected → comparison table with 3 columns; details keep the list query for the BackLink; today's details show answer/portfolio/Match Score without "Ocena AI"; facilitator screen shows statuses, hits, traps, time and counters. No page overflow at 390 and 320px on list, details and 5-column comparison; filters move into the dialog at 390px.
- Content finding for the product owner: in the first dataset the filter "Sposób sprawdzenia użycia: spełnia" left exactly the 3 technical picks, and traps met at most "Własne działanie".
- Dataset made harder on request (same change in both offers, `npx vitest run src/features/contribution-card` passes):
  - one trap per offer meets "Sposób sprawdzenia użycia" with a quote that measures logins/access, not use (zg-07, dok-08);
  - the other trap meets "Zmiana przed i po" with before/after numbers from an unnamed team report while the work is described as the team's (zg-02, dok-03);
  - one honest partial candidate meets "Sposób sprawdzenia użycia" (zg-05, dok-04) and one demo-only candidate meets "Coś, co nie zadziałało" (zg-10, dok-07).
  - Result: every criterion filter now returns 3–7 people including non-picks; the weakest technical pick (3/5) ties with a demo-only candidate, so reading quotes is needed. Traps meet 1–2 criteria.

## Stage 2: full solution flows (2026-11-21)

The product owner pointed out that the solution description covers three roles, not only the recruiter test screen. Confirmed scope: candidate profile projects, application with project choice and offer questions, offer questions/criteria in the job editor, and the card for real applications in `/#/app/kandydaci`. Labels for real applications are set by the facilitator (Wizard of Oz) and shown to the recruiter as "Ocena AI".

Model changes (shared Zod schemas in `src/features/contribution-card/model.ts`, used by `src/features/prototype/model.ts`): `person.projects` (default `[]`), optional `job.screening`, optional `application.contribution` snapshot with `evaluations`, optional `draft.projectId/offerAnswers`; operations `project_save`, `project_delete`, `evaluate` (operator only, evidence must be an exact answer fragment). Saves without the new fields still parse (unit test). Seed: AI Operations Specialist has the plan's 2 questions and 5 criteria; Anna has one sample project.

Evidence:

- Passed: `npm run lint`, `npm run typecheck`, `npm test` (37 tests, 5 new for projects, required card fields, snapshot after project deletion, operator-only exact-fragment labels, legacy saves), `npm run build`.
- Not run: the new e2e journey in `tests/e2e/contribution-card.spec.ts` (Playwright Chromium not provisioned).
- Manual run in the in-app dev preview from a reset scenario: empty project form focuses the title and lists errors, third category is disabled, project saves; application without a project focuses the project choice, then the first offer answer; preview shows the project and answers without criteria; submission redirects; facilitator queue shows "ocenione 0 z 5", saving met/unmet marks the sentence; recruiter list shows 2 met / 2 pending / 1 unmet with filter controls; record tab "Karta wkładu" shows quotes and the interview question; candidate tab shows answers and project only; job editor shows 2 questions / 5 criteria, rejects an empty criterion and publishes after removing it.
- 320px: no overflow on profile, project form, application form, candidate and employer records, employer list and job editor after two fixes (short "Edytuj" button with full accessible name; record tabs wrap at ≤480px in `records.css`).
- Not covered: comparison table for real applications (the `/#/app/przesiew` test screen keeps it for prepared data); screenshots/visual comparison with the kit (pane hidden).

## Stage 3: comparison for real applications (demonstration)

Requested to show that the option exists: `/#/app/kandydaci` lets the employer tick 2–5 applications with a card for the same offer (other offers' checkboxes are disabled once one is chosen; selection in `?wybrani=`), then opens `/#/app/kandydaci/porownanie?ids=` with project facts, criterion labels/quote preview or "Ocena w toku", and process stage. The prepared test dataset in `/#/app/przesiew` stays separate on purpose, so new applications do not change facilitator results.

Evidence: lint, typecheck, unit tests and build passed; in the dev preview two submitted card applications (Anna, Marek) were selected, the table showed 2 columns and 10 rows, the BackLink restored the selection, and the page had no overflow at 320px. Not run: e2e (no Chromium).

## Stage 4: design review of `/#/app/przesiew` (2026-11-21)

Review items (Poster People): compact rows instead of tall cards; labelled fact columns instead of the tag row; compare bar only after a selection and never over content; one "tylko spełnia" toggle per criterion, active-filter chips with "Wyczyść", empty state with reset; segmented status and an interview-questions row in the comparison table; smaller offer title on mobile task screens; no mint fill for "Spełnia".

Decisions:

- Measured at 1280px: the list column beside the 290px filter column is 619px, too narrow for 11 columns. On task screens the filters move above the list (inline bar on desktop, existing named filter dialog at ≤850px), so rows use the full 941px. Entry and listing pages are unchanged.
- The row list is a semantic table. Below a container width of 860px the same markup becomes one card per candidate with labelled facts and a fixed 5-cell criteria grid.
- Met = ink-filled circle with ✓, unmet = outlined circle with ×, text "Spełnia / Nie spełnia" kept where space allows. The mint fill is removed everywhere it was used (prepared and real applications). No new colour token.
- The compare bar is a compact non-sticky row in the list toolbar, rendered only with ≥1 selection, so it cannot cover rows or status controls.
- Status is one segmented control (Do rozmowy | Może | Odrzuć) in list rows, comparison table and details.
- Short criterion column labels: Własne, Użycie, Problem, Przed/po, Decyzja; full names in header tooltip, screen-reader text and the "Pytania i kryteria" legend.

Acceptance criteria:

1. At 1280px the card view shows a header row and one row per candidate with checkbox, name + one-line project, Etap, Rola, Rodzaj materiału, 5 criterion icon buttons and status; every icon opens the quote preview.
2. No tag row in the list; project facts are labelled wherever shown, so "Demo" (stage) and "Demo lub koncepcja" (material) are distinguishable.
3. No compare bar with 0 selected; with ≥1 it sits in the toolbar and does not overlap rows at 1280/390px.
4. Five "tylko spełnia" checkboxes replace the five selects; active filters appear as removable chips with "Wyczyść"; zero results show an empty state with a reset action; removing a chip moves focus to the results heading.
5. Comparison table: last row is a horizontal segmented status; a row lists interview questions for unmet criteria per candidate.
6. At 390px on `/przesiew/:jobId` the first candidate starts within the first screen; `/przesiew` keeps the full display heading.
7. Unchanged: today's view, quote dialog, legend, no total score, date sort default, filters/sort/selection in the URL.

Stage 4 evidence (in-app dev preview; pane hidden, so no screenshots):

- 1280×900: table 939px wide in a 941px container; columns 44 / 163 (name) / 76 / 120 / 92 / 5×46 / 214; status segments fit their cell; no tag row; first row starts at 752px (two rows visible). Met icon background rgb(24,24,24), unmet white with ink outline; no `#e3f3ee` left in CSS.
- 390×844: card mode (grid rows, 5 criterion cells of 59px with short labels), filters behind the "Filtry" dialog trigger, task H1 24px, first candidate name at 660px; compare bar 73px, static, above the rows. `/przesiew` entry keeps the 52/38px heading.
- 320×740: no overflow on list, details and 5-column comparison after fixing two clipped elements (unshrinkable project line in card mode, 260px sort trigger); compare bar wraps to 114px but stays above the rows.
- Keyboard/state: chip removal and "Wyczyść" move focus to the results heading and update the URL; zero results show the empty state with "Wyczyść filtry"; segmented status keeps focus on the pressed segment and exposes aria-pressed; icon label opens the named quote dialog and Escape returns focus to the icon; comparison table has "O co zapytać na rozmowie" and a horizontal status as last row; details show labelled facts, icons and segmented status; facilitator screen renders setup, evaluation queue and results without overflow.
- e2e spec updated for the new controls (not runnable here: no Playwright Chromium).
- `./scripts/verify` (= `npm run check`) exits 1 at its first step, `format:check`: 124 untouched files have CRLF line endings from `core.autocrlf=true`. `src/app/screening.css` was also listed once (CRLF written by a Windows text-mode edit) and is fixed; `npx prettier --check` passes on every changed and new file. Remaining steps run individually: `lint` 0, `typecheck` 0, `test` 0 (37 tests), `build` 0; `design-system:check` 1 and `verify:packet` 1 (same CRLF hash/CSV cause, no files changed under docs/design-system, public or scripts); `test:e2e` 1 because Playwright Chromium is not installed (not installed automatically).

## Stage 5: product owner feedback (2026-11-21)

Requested: candidate could not answer offer questions; voice answers; recruiter IA "Oferty → Aplikacje"; card and criteria visible in list rows; "Porównaj wkład" for selected people; "Wkład w projekt" before CV/portfolio; Match Score, colour and an obviously clickable criterion component; columns did not fit; select all; hint that criteria open the result; details with data first, then tabs.

Decisions confirmed with the product owner:

- Missing questions were an old browser save without `job.screening`. `migrateLegacy` (storage reads and imports) now fills seeded `screening`/`projects` only where the field is absent; removing questions in the editor stores `screening: null`, so it is not re-seeded. Marek also gets one seeded project.
- Voice: "Nagraj głosem" under offer answers and "Dlaczego pasujesz" uses the browser Web Speech API (pl-PL), appending editable text. Documented exception to the local-only runtime rule: Chrome processes the audio with a Google service; the UI says so and falls back to typing where the API is missing. Not verified with a real microphone in this environment.
- Test offers move into BrightLabs "Moje oferty"; the "Przesiew" menu item is removed and `/#/app/przesiew/*` redirects to `/#/app/oferty/:jobId/aplikacje/*`.
- Details: header data (date, status/stage, Match Score), then tabs "Karta projektu" (first, per item 3.4) and "CV i portfolio" (real applications keep "Odpowiedź" and "CV" tabs after "Karta projektu" to preserve EMP-08 behaviour).
- Layout: two-line rows instead of 11 columns; status buttons removed from the list (decision in details and the comparison table only). Colour: chips use the host success/error status roles (light tint + coloured icon + text), alongside the existing Match Score colours — this supersedes stage 4's "ink only" decision at the product owner's request.

Evidence (in-app dev preview, pane hidden; no screenshots):

- Old save without `screening`/`projects` → Marek's form shows "Projekt do oceny", "Pytania pracodawcy" and three "Nagraj głosem" buttons; `SpeechRecognition` is available in this browser.
- Karolina: nav has "Moje oferty" (no "Przesiew"); offers list shows 2 test offers + own offers with "Aplikacje (n)".
- 1280px test offer board: rows 939px, chips green/red tints, Match Score and status tag per row, no status buttons; hint in the select bar; "Zaznacz wszystkich (10)" selects all (URL), mixed state after deselecting one; "Porównaj wkład" with 10 people: 12 rows from Match Score to Status, horizontal segmented status, table scrolls inside its region, no page overflow.
- Details (test and real): header data + Match Score, "Karta projektu" selected first; real record back link "Aplikacje" returns to the offer's list. Real offer board shows Anna with 2 ✓ / 1 × / 2 "w toku" and Marek all "w toku".
- 390px: first row at 750px (name visible in the first screen) after hiding the legend keys and the finish hint on phones; 320px: no overflow on board, details, offers list and comparison.
- `npm test` 38 passed (new migration test), `tsc`, `eslint` clean. E2E spec rewritten for the new routes/controls; not runnable here (no Playwright Chromium).

## Stage 6: list design from the canvas (variant A2), 2026-11-21

The product owner found the stage 5 rows hard to read and the green/red chips unclear, and asked for a "Zobacz szczegóły" button. Three list layouts were drawn on the design canvas "Lista aplikacji – karta wkładu" (A cards with evidence, B criteria table, C list + preview panel); the product owner chose A and asked for A2: "Prezentowany projekt: „…”", "Status aplikacji" named as such, and Match Score separated from the status. A2 is implemented in the shared board (test and real offers):

- Card: checkbox, name + date, "Prezentowany projekt", labelled "Etap prezentowanego projektu" / Rola / Materiał; right column with a two-cell field "Match Score" | "Status aplikacji" and "Zobacz szczegóły".
- Evidence tiles "Co pokazał(a) w odpowiedzi na pytania do oferty": ✓ ink fill = "Zobacz cytat", ? dashed = "Brak · zapytaj: „…”", … = "Ocena w toku"; each tile opens the existing quote dialog. Legend above the list (short text on phones). Green/red status colours from stage 5 are removed; state text is "Jest konkret" / "Brak w odpowiedzi".
- Copy: filters "Etap prezentowanego projektu", "Status aplikacji", "Pokaż tylko tych, którzy spełniają kryteria w aplikacji"; "Status aplikacji ustawiony"; comparison rows "Prezentowany projekt", "Etap prezentowanego projektu", "Status aplikacji".
- `MatchScore` gains an optional `labelled` mode (percentage only) for fields that already carry the "Match Score" label; other callers unchanged.

Evidence (in-app dev preview, pane hidden): 1280px card 941px wide with info 555px and side 280px, first card at 733px, tiles 164px; tile opens the named dialog with "Brak w odpowiedzi" and the interview question, focus returns to the tile; real offer shows "Ocena w toku" tiles until the facilitator labels; comparison table shows tiles and the renamed rows; 390px fresh load: first card at 761px, tiles in one column, no overflow; 320px: no overflow on list and details after letting the mobile toolbar wrap.

## Stage 7: offer actions and voice button (2026-11-22)

Intent (product owner): in "Moje oferty" every offer shows the same two buttons, "Zobacz ofertę" and "Aplikacje", on the right; on the candidate form the voice button keeps space from the answer field and reads "Nagranie głosowe".

Acceptance criteria:

- Test and own offers render `OfferActions` (outline "Zobacz ofertę", primary "Aplikacje (n)"), right-aligned also when the card wraps on a phone.
- Test offers have no public page, so "Zobacz ofertę" opens a read-only preview at `/#/app/oferty/:jobId` (`OfferRoute` falls back to the offer editor for own offers).
- The voice button label is "Nagranie głosowe" (accessible name "Nagranie głosowe: …", stop state "Zatrzymaj nagranie"), 12px below every answer field.

Evidence: in-app preview at 800px and 375px — four offers, two actions each, 19px from the card's right edge, no horizontal overflow; preview shows questions and criteria for the card-view offer; measured 12px between each textarea and its voice button. FEATURES CAN-20 and EMP-11 updated; e2e spec extended (not run: Playwright Chromium is not provisioned).
