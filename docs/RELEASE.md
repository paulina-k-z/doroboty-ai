# Publishing the prototype (Vercel)

The public prototype is a static build hosted on Vercel.

| Item                  | Value                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------- |
| Production address    | https://doroboty-ai-candidate-project-contribution.vercel.app (share this one)        |
| Other addresses       | doroboty-ai-kappa.vercel.app and doroboty-ai-pk-7720.vercel.app (Vercel defaults)     |
| Incident owner        | The product owner, contacted by e-mail; the address is kept private (not on the site) |
| Vercel project / team | `doroboty-ai` in team `pk-7720` (Hobby plan), owned by the product owner's account    |
| Upload                | Prebuilt static files only (Build Output API v3); no source code, no build on Vercel  |
| Environment variables | None                                                                                  |
| Git integration       | Not connected on purpose: pushes do not deploy, and the repository is never uploaded  |
| Indexing              | `index.html` sets `noindex, nofollow`; anyone with the link can open the site         |

Only the built `dist/` is uploaded, so instructor material in docs/source and the Git history never reach Vercel.

## Publish a new version

Run from the repository root on a clean, committed tree (Node 24, Vercel CLI logged in as the project owner; `vercel whoami`). The `.vercel/` link folder is local and ignored by Git; on a new machine run `vercel link --yes --project doroboty-ai` first.

1. `./scripts/verify` — must pass.
2. Assemble the prebuilt output from the fresh `dist/`:

   ```sh
   rm -rf .vercel/output
   mkdir -p .vercel/output/static
   cp -r dist/. .vercel/output/static/
   printf '{\n  "version": 3\n}\n' > .vercel/output/config.json
   ```

   (`vercel build` is not used: on Windows it fails without symlink permission.)

3. `vercel deploy --prebuilt --prod --yes`
4. Walk through [RELEASE_SMOKE_CHECK.md](RELEASE_SMOKE_CHECK.md) on the production address in a private window and record the result, the commit and the Vercel deployment ID (`vercel inspect <url>`).

## Roll back

Each production deployment stays available in Vercel. If the new version fails the smoke check:

1. `vercel ls doroboty-ai` — find the last deployment that worked (target Production, status Ready).
2. `vercel rollback <that deployment URL or ID>` — the production address points to it again within seconds; no rebuild.
3. Re-run the smoke check, then fix the problem in the repository and publish again.

The same is available in the Vercel dashboard: project → Deployments → previous deployment → "Instant Rollback". Visitors' data lives only in their browsers, so a rollback never loses data; a version that changes the saved-data format must still be checked against older saves (see FEATURES.md and `migrateLegacy`).

## If the site is down

1. Open the production address in a private window. If Vercel itself shows an error, check https://www.vercel-status.com.
2. If our latest version is broken, roll back as above.
3. If the account or project is affected (for example a lost login), sign in at vercel.com; enable two-factor authentication for the owner account.

## Addresses

All three addresses are project domains and always point to the current production deployment. Saved scenarios live in each visitor's browser per address, so a visitor who switches between addresses sees separate data. Share only the main address above.
