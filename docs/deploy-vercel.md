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
2. `src/scripts/restore-neon.ts` copies the rows in (see below).

### Why a script instead of `pg_restore --data-only`

The dump lists tables alphabetically, so children (e.g. `payload_preferences_rels`)
come before parents (`users`). A plain restore therefore needs foreign-key
triggers disabled — and both ways to do that (`pg_restore --disable-triggers`,
`SET session_replication_role = replica`) require a real Postgres superuser.
Neon's `neondb_owner` is not one: they fail with
`permission denied: "RI_ConstraintTrigger_..." is a system trigger`.

`src/scripts/restore-neon.ts` reads the dump, copies each table with
`pg_restore --table` **parents first** (order computed from the target's own
foreign keys) through a single `psql --single-transaction`, then advances every
`id` sequence to the restored maximum so the next admin insert never collides.
It skips `payload_migrations` entirely and refuses to run unless the target is
freshly migrated and empty. If the role *does* allow `replica`, it uses one bulk
COPY pass instead.

Rehearsed locally against a non-superuser role that has the same limits as Neon:
343 rows across 36 tables restored, counts matched the source, Payload read the
content back and the admin user logged in.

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

# 2. Preview the restore plan (nothing is written).
NEON_DATABASE_URL="$NEON_DATABASE_URL" npx tsx src/scripts/restore-neon.ts \
  ".backups/db-$STAMP.dump" --dry-run

# 3. Copy the rows. One transaction: all 343 rows land or none do.
NEON_DATABASE_URL="$NEON_DATABASE_URL" npx tsx src/scripts/restore-neon.ts \
  ".backups/db-$STAMP.dump"
```

Expected output: `Restored 343 rows (parent-first order). Row counts match the dump.`
`pg_restore` / `psql` come from the local PostgreSQL install and must be on
`PATH` (Homebrew: `/opt/homebrew/bin`, version 14.20 works against Neon).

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

The content type is sniffed from the file's bytes first and only then from its
extension, so odd filenames such as `.jpg` still upload as `image/jpeg`.

### Where images are served from

| Environment | `BLOB_READ_WRITE_TOKEN` | Stored `url` in DB | Images load from |
| --- | --- | --- | --- |
| Local dev | absent | `/api/media/file/<name>` | `public/media` on disk |
| Vercel | present | `/api/media/file/<name>`, rewritten on every read | `<store>.public.blob.vercel-storage.com/<name>` directly |

In production the Blob plugin runs with `disablePayloadAccessControl`, so the
`afterRead` hook replaces every media/document URL (including `sizes.*`) with
its direct public Blob URL. The database rows are not modified. If the token is
missing at runtime the plugin is disabled, Payload falls back to its local-disk
handler, and every `/api/media/file/*` request returns
`500 {"errors":[{"message":"Something went wrong."}]}` because `public/media`
is gitignored and absent on Vercel. In that case check that the Blob store is
connected to the project's **Production** environment (the token should start
with `vercel_blob_rw_<current store id>_`) and redeploy.

As a safety net, `NEXT_PUBLIC_BLOB_BASE_URL` makes the frontend rewrite any
`/api/media/file/*` or `/api/documents/file/*` URL to the public Blob store
itself (`src/lib/blob-url.ts`). Set it in Vercel to
`https://<store-id>.public.blob.vercel-storage.com` so images keep loading even
when the token is missing; leave it unset locally so uploads are read from
`public/media`. This only affects public reads; admin uploads still require
`BLOB_READ_WRITE_TOKEN` to be connected to the Production environment.

## 5. Environment variables

Set these in **Project → Settings → Environment Variables** (Production and
Preview):

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | the Neon pooled connection string |
| `PAYLOAD_SECRET` | a fresh long random string — do not reuse the local one |
| `NEXT_PUBLIC_SITE_URL` | `https://itzabdullah.com` |
| `NEXT_PUBLIC_BLOB_BASE_URL` | `https://<store-id>.public.blob.vercel-storage.com` |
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

Notes:

- `NEXT_PUBLIC_SITE_URL` is commented out in the local `.env` (it defaults to
  `http://localhost:3000`). It **must** be set in Vercel, otherwise canonical
  URLs, sitemap, Open Graph and OAuth redirects point at localhost.
- `PAYLOAD_SECRET` must be new: changing it only invalidates existing admin
  sessions, which is fine on a fresh deployment.
- Generate the secret with `openssl rand -base64 32`.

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

## 7. Domain (itzabdullah.com)

DNS currently lives at Hostinger (`ns1/ns2` → `*.dns-parking.com`) and the apex
points at Hostinger parking (`2.57.91.91`). Mail is also on Hostinger
(`MX mx1/mx2.hostinger.com`, SPF TXT `include:_spf.mail.hostinger.com`).

1. Vercel → Project → **Settings → Domains → Add** `itzabdullah.com`, then add
   `www.itzabdullah.com` and choose **Redirect to apex** (or the reverse — one
   canonical host).
2. Vercel shows the exact records to create. With the current Hostinger DNS
   setup, in **hPanel → Domains → DNS / Nameservers**:
   - `A` record `@` → `76.76.21.21` (replace the parking IP)
   - `CNAME` record `www` → `cname.vercel-dns.com` (replace the existing one)
   - leave every `MX` and `TXT` (SPF) record untouched — domain email keeps
     working because only web traffic moves.
3. Wait for Vercel to verify (usually minutes; DNS propagation can take up to a
   few hours). HTTPS is issued and renewed automatically.
4. Alternative: switch the domain's nameservers to `ns1.vercel-dns.com` /
   `ns2.vercel-dns.com` and let Vercel manage DNS — then recreate the MX/SPF
   records in Vercel's DNS panel first so mail is not interrupted.

Do the DNS change only after the preview deployment looks correct, so the live
domain never shows a broken site.

## 8. Cutover

1. Deploy to a preview URL first and check: home, `/projects`, `/blog`,
   `/about`, `/contact`, `/recommendations`, `/admin`, and that images load.
2. Confirm an image URL resolves to `*.public.blob.vercel-storage.com`.
3. Add `itzabdullah.com` per section 7.
4. Rotate the admin password after the first production login.
5. After confirming production is correct, remove the one-off
   `BLOB_READ_WRITE_TOKEN` from your local shell history. Local `.env` stays
   pointed at the local database; day-to-day edits happen in the production
   admin panel from then on.

## Rollback

Nothing in this process modifies the local database. To abandon a deploy, delete
the Neon database and the Blob store; the local `.backups/` dump and
`uploads-*.tar.gz` remain the source of truth.
