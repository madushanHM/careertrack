# CareerTrack

[Explore the interactive demo](https://careertrack-ten-omega.vercel.app/?demo=1) · [Sign in](https://careertrack-ten-omega.vercel.app/)

Try all six stages with synthetic data. No account is required. Demo changes stay in memory and reset on refresh. Use sample information only.
![Dashboard](screenshots/dashboard.png)

[Board](screenshots/board.png) · [Calendar](screenshots/calendar.png) · [Mobile](screenshots/mobile.png) · [API and interview guide](DEVELOPER.md)

## Run the local demo

Use Node 24.12+ and npm from this directory.

```sh
npm ci
npm run demo
```

Visit http://127.0.0.1:3000. No keys are needed. Demo mode binds to loopback and stores synthetic examples in demo.sqlite. Use the exit icon beside Alex Morgan to register a separate local account. Open a row or card to edit, schedule, change stage or delete. On touch devices use the stage selector. To start with a fresh database run `DEMO_DB=new.sqlite npm run demo` on Linux or macOS. Demo accounts remain on this machine. The guest workspace is shared by all guest sessions. Use synthetic information only.

## Configure the hosted database

1. Create a Supabase Free project. If the free allocation is unavailable, keep using the demo. In its SQL editor run migrations/001.sql once against a fresh project. The migration expects Supabase's auth schema and roles.
2. Enable email/password authentication with email confirmation. Configure the Auth site URL and allowed redirects for your exact app origin. For local production-mode testing use http://localhost:3000.
3. Copy .env.example to .env and set SUPABASE_URL to the project API origin and SUPABASE_ANON_KEY to the publishable key or legacy anon key. Both are public client configuration. Never use a secret key, service role or database password. Keep .env out of Git.
4. Run `npm run build && npm start`. Register and confirm an address. Sign in on a second device at the same hosted URL to see saved records after reload. Use a second account to confirm it sees an empty collection. Demo data is never uploaded.
5. Before real use verify email delivery limits, provider quotas, backups and retention. Use HTTPS outside localhost. Restrict signups to your needs in Supabase. Deleted jobs leave a history entry with the company, role and stage. Deleting the Supabase user cascades to both tables.

## Vercel Hobby deployment

1. For a personal, non-commercial project, import this GitHub repository in a Vercel Hobby workspace. Grant access only to this repository. Stop if payment details or a paid plan are required.
2. Keep the repository root, Vite preset and Node 24.x. The build creates dist. Vercel serves those assets and routes /api/* to the Express handler in api/index.js.
3. Add SUPABASE_URL and SUPABASE_ANON_KEY in the production environment before deploying. Use the Supabase publishable key. Both values are visible to browsers. Leave PORT unset.
4. Deploy and set the production HTTPS origin in Supabase Authentication under URL Configuration for Site URL and allowed redirects. Redeploy after environment changes.
5. Check /api/config for the project URL and public key. Confirm registration and login, then verify separate accounts cannot see one another’s jobs. Vercel Git integration can deploy main directly. Leave the optional Render hook disabled.

## Alternative Render deployment and CI

Create a new repository with this directory as its root. Include the hidden workflow and ignore files. Avoid copying local SQLite files or .env. GitHub Actions runs on pushes and pull requests. Use a public repository with standard free runners or ensure private Actions spending is capped at zero.

Connect that repository to a Render **Free** Node web service only if the free option is available without paid upgrades. Use Node 24.22.3, build command `npm ci --include=dev && npm run build`, start command `npm start`, and the two Supabase settings above. Let Render assign PORT. Use /api/config for a basic liveness check. Disable automatic deploys in Render if using the gated workflow. Add the HTTPS service origin to Supabase Auth and set it as the site URL. Free services may sleep or pause.

For subsequent deploys store the Render deploy hook as the GitHub Actions secret RENDER_DEPLOY_HOOK and set the repository variable ENABLE_RENDER to true. Successful main pushes then request a deploy. Check Render logs for completion. Database changes remain manual. Apply backward-compatible migrations first, and revert the code commit to roll back an app change. No hosting, billing or repository connection is required for local use.

## Verification

- `npm test` runs Vitest, Supertest and a temporary PostgreSQL engine with simulated Supabase identities.
- `npm run build` type-checks React and creates dist.
- `npm run smoke` after building starts a temporary in-memory demo on port 3100 and captures four real screenshots. Requires Bash, curl and Chromium. Set CHROME to your browser executable if it differs from /usr/bin/chromium. The script exercises drag-and-drop, CSV download, CRUD, search, registration and session changes.
