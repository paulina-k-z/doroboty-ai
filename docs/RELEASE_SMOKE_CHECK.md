# Post-publication smoke check

Run this right after publishing a new version of the static build, in a private browser window (so no earlier local scenario is loaded). Use only the prepared fictional personas. It takes about five minutes. Record the date, the published address, the commit and the result in docs/production-readiness.html (via the production-readiness workflow) or in the release note.

| #   | Action                                                                   | Expected result                                                                                        |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 1   | Open the published address over `http://`                                | The browser ends on `https://` with a valid certificate.                                               |
| 2   | Open the homepage                                                        | The pink "Prototyp edukacyjny" strip, illustration, logos and job cards are visible; no browser error. |
| 3   | Open "Oferty", then one offer; copy its address and open it in a new tab | The same offer opens directly (hash deep link works on the host and in its sub-path).                  |
| 4   | Choose Anna Kowalska, apply to an offer with the prepared CV             | The application is submitted and appears in "Moje aplikacje".                                          |
| 5   | Switch to the employer of that offer and record a decision               | The decision is saved and visible in the application history.                                          |
| 6   | Reload the page                                                          | The application and decision are still there.                                                          |
| 7   | Open "Prywatność" from the strip                                         | The privacy page opens and mentions dictation.                                                         |
| 8   | Developer tools → Network, reload                                        | Requests go only to the published host (no other domains).                                             |
| 9   | Check the page on a phone (or a 390px-wide window)                       | No sideways scrolling; strip, header and offer content readable.                                       |

If any step fails, re-publish the previous working commit (rollback) and fix it before sharing the link further. Rollback and recovery steps for the chosen hosting are added once hosting is selected.
