# Landing Page + EmDash

This project is an Astro SSR site with EmDash mounted under `/_emdash/*`.

## Local development

Local development is intentionally simple:

1. Copy `.env.example` to `.env`
2. Run `npm install`
3. Run `npm run dev`
4. Open the local URL printed by Astro, usually `http://localhost:4321/_emdash/admin`

If EmDash shows the login/setup screen in local dev, use the built-in dev bypass route from upstream EmDash on the same local port Astro printed:

```text
http://localhost:4321/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin
```

That route is for **dev mode only**. It should never be used as part of the production workflow.

## Env policy

Use only these two env files in normal development:

- `.env.example` — committed template
- `.env` — your local runtime values

Do not use `.env.local` or `.env.vercel` as part of normal app setup. Those are Vercel/pulled-secret artifacts, and they should not be required for clone-and-run local development.

## Important variables

```bash
EMDASH_RUNTIME_ENV=local
EMDASH_AUTH_SECRET=<long-random-secret>
EMDASH_PREVIEW_SECRET=<long-random-secret>
EMDASH_DATABASE_MODE=sqlite
```

Optional:

```bash
DATABASE_URL=<postgres-connection-string>
EMDASH_OAUTH_GOOGLE_CLIENT_ID=<google-client-id>
EMDASH_OAUTH_GOOGLE_CLIENT_SECRET=<google-client-secret>
EMDASH_OAUTH_GITHUB_CLIENT_ID=<github-client-id>
EMDASH_OAUTH_GITHUB_CLIENT_SECRET=<github-client-secret>
```

### What `EMDASH_RUNTIME_ENV` does

- `local` — local-first defaults, local cookies, SQLite unless you explicitly opt into Postgres
- `production` — production-like behavior outside Vercel for smoke testing

Vercel runtime still wins automatically. Setting `EMDASH_RUNTIME_ENV=local` will **not** downgrade real Vercel production behavior.

If you set `EMDASH_RUNTIME_ENV=production`, run behind HTTPS and provide `DATABASE_URL`. That mode enables secure cookies and fails closed without Postgres so auth and persistence do not silently degrade.

## Database/session behavior

- Local runtime defaults to SQLite unless `EMDASH_DATABASE_MODE=postgres`
- Production/Vercel requires `DATABASE_URL`
- Production sessions are stored in shared Postgres-backed storage when `DATABASE_URL` is configured
- Local sessions stay file-based under `.astro/session`

This keeps local clone-and-run easy while avoiding serverless session loss in production.

## Preview notes

Preview URL generation requires `EMDASH_PREVIEW_SECRET`.
If it is missing, EmDash preview requests can fail.

This project also includes a compatibility route under `/posts/[slug]` so EmDash preview/admin links can resolve cleanly.

## OAuth callback URLs

If you enable OAuth, register the callback URLs using the **exact deployed origin**:

- `/_emdash/api/auth/oauth/google/callback`
- `/_emdash/api/auth/oauth/github/callback`

Passkeys also require exact origin/RP ID consistency, so domain/protocol mismatches can break auth.

## Reset local auth/setup state

If local setup/auth gets into a bad state, reset the SQLite files:

```bash
rm -f data.db data.db-shm data.db-wal
```

Then restart `npm run dev` and revisit either:

- `/_emdash/admin/setup`, or
- `/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin`

## Common commands

| Command | Action |
| :-- | :-- |
| `npm install` | Install dependencies |
| `npm run dev` | Start local dev server |
| `npm run build` | Build production output |
| `npm run preview` | Preview built output |
| `npm run astro -- check` | Run Astro diagnostics |
