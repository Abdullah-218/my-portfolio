# Deploying to Vercel (free tier)

Target stack: **Vercel Hobby + Neon Postgres + Vercel Blob + Resend** — $0/month
within the free tiers. The domain (`itzabdullah.com`) is already owned.

Everything below is reversible. The local database and uploads are backed up in
`.backups/` (gitignored) before anything is touched.

## Why the two-step database transfer

Payload's dev mode creates the schema by *pushing* the model and records a
single `dev` row with `batch = -1` in `payload_migrations`. Production never
pushes; it only runs files from `src/migrations/`.

`getMigrations()` ignores `batch = -1`, so a plain `pg_restore` of the local
database into Neon would leave Payload believing the initial migration had never
run — and `payload migrate` would then fail trying to recreate existing tables.

The transfer therefore splits schema from data:

1. `payload migrate` builds the schema from `src/migrations/` and records the
   migration as batch 1.
2. `pg_restore --data-only` copies the rows in.

The only conflict is the `payload_migrations` row itself, which is expected and
harmless — the migrated row is the correct one to keep.

## 1. Create the Neon database

1. In the Vercel dashboard, open the project → **Storage** → **Create Database**
   → **Neon**. Pick the region closest to your Vercel functions.
2. Copy the **pooled** connection string. It looks like:
   `postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`
3. Keep `?sslmode=require` — Neon rejects unencrypted connections.

## 2. Create the Blob store

1. **Storage** → **Create Database** → **Blob**.
2. Vercel injects `BLOB_READ_WRITE_TOKEN` into the project automatically. No
   manual copy is needed for the deployed app, but you do need the token locally
   for step 4.

## 3. Transfer the database

Back up first (skip if `.backups/` already has a recent dump):

```bash
STAMP=$(date +%Y%m%d-%H%M%S)
pg_dump --no-owner --no-privileges --format=custom \
  --file=".backups/db-$STAMP.dump" "$LOCAL_DATABASE_URL"
```

Then, against Neon:

```bash
export NEON_DATABASE_URL='postgresql://...neon.tech/neondb?sslmode=require'

# 1. Schema from the migration files, recorded as batch 1.
DATABASE_URL="$NEON_DATABASE_URL" npx payload migrate

# 2. Rows only. The payload_migrations conflict is expected.
pg_restore --no-owner --no-privileges --data-only --disable-triggers \
  --dbname="$NEON_DATABASE_URL" ".backups/db-$STAMP.dump"
```

Verify:

```bash
DATABASE_URL="$NEON_DATABASE_URL" npx payload migrate:status   # initial -> Ran: Yes
psql "$NEON_DATABASE_URL" -c "select count(*) from projects;"  # 8
```

Do **not** run `npm run seed` — it would overwrite the real content.

## 4. Copy uploads into Blob

```bash
BLOB_READ_WRITE_TOKEN='vercel_blob_rw_...' npx tsx src/scripts/upload-to-blob.ts --dry-run
BLOB_READ_WRITE_TOKEN='vercel_blob_rw_...' npx tsx src/scripts/upload-to-blob.ts
```

The script uploads every file the database references (including generated image
sizes) under its bare filename, which is the key the adapter resolves for these
documents. It never writes to the database.

It also reports rows whose files are missing from disk. `media` id 29
(`at_IIT.jpg`) is one such pre-existing broken record; add `--prune-missing` to
delete it.

## 5. Environment variables

Set these in **Project → Settings → Environment Variables** (Production and
Preview):

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | the Neon pooled connection string |
| `PAYLOAD_SECRET` | a fresh long random string — do not reuse the local one |
| `NEXT_PUBLIC_SITE_URL` | `https://itzabdullah.com` |
| `RESEND_API_KEY` | from Resend |
| `RESEND_FROM_EMAIL` | `onboarding@resend.dev` until the domain is verified |
| `RESEND_FROM_NAME` | `Portfolio-Contact` |
| `CONTACT_NOTIFY_EMAIL` | the Resend account's signup address |
| `GEMINI_API_KEY` | for the assistant |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | OAuth app for recommendation verification |
| `GITHUB_CALLBACK_URL` | `https://itzabdullah.com/oauth/github/callback` |
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | LinkedIn OAuth app |
| `LINKEDIN_CALLBACK_URL` | `https://itzabdullah.com/oauth/linkedin/callback` |
| `NEXT_PUBLIC_CALENDLY_URL` | booking link, if used |

`BLOB_READ_WRITE_TOKEN` is injected by the Blob integration — do not set it by
hand.

Update the GitHub and LinkedIn OAuth apps so their callback URLs point at the
production domain, otherwise recommendation verification breaks in production.

## 6. Build command

`vercel.json` sets the Build Command to run migrations before the build:

```
if [ "$VERCEL_ENV" = "production" ]; then npx payload migrate; fi && npm run build
```

Migrations only run on production deploys, so preview builds never touch the
schema. `npx payload migrate` is a no-op when the migration is already recorded,
which makes it safe to run on every production build.

## 7. Cutover

1. Deploy to a preview URL first and check: home, `/projects`, `/blog`,
   `/about`, `/contact`, `/recommendations`, `/admin`, and that images load.
2. Confirm an image URL resolves to `*.public.blob.vercel-storage.com`.
3. Add `itzabdullah.com` under **Settings → Domains** and point DNS at Vercel.
4. Rotate the admin password after the first production login.

## Rollback

Nothing in this process modifies the local database. To abandon a deploy, delete
the Neon database and the Blob store; the local `.backups/` dump and
`uploads-*.tar.gz` remain the source of truth.
