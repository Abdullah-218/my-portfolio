# my-portfolio

A content-managed portfolio built with **Next.js 16 (App Router)**, **Payload CMS 3**, and **PostgreSQL**.

Every piece of public content is editable from `/admin`. No deploys to change a role line, a skill, a featured project, a timeline entry, or the About copy.

## What the admin controls

| Content | Where | Notes |
| --- | --- | --- |
| Name, role, tagline, highlighted tagline phrases, availability, location, socials, resume PDF, portrait | Globals → Site settings → Profile | Tagline text drives the hero and About intro; add exact phrases to `Green phrases` to accent them on both |
| Contact block: email, location, timezone, status, stack, GitHub, LinkedIn, booking link, resume | Globals → Site settings → Contact | Values render in accent; GitHub and LinkedIn become links |
| Resume PDF | Documents, then Site settings → Contact → `resumeFile` | Upload a PDF, select it in settings; About shows `→ resume · view pdf ↗ · download ↓`, the hero button and the terminal use the same file. `resumeUrl` is only a fallback link |
| Logo | Media, then Site settings → Profile → `logo` | Source mark for the browser-tab favicon (the header keeps its green dot). The served icons are static exports in `public/`: `favicon.ico` (16/32/48/64), `favicon-32x32.png`, `favicon-16x16.png`, `apple-touch-icon.png`, `apple-touch-icon-precomposed.png`. Replace these files if the logo changes |
| Long-form About bio | Globals → Site settings → About | Rich text |
| Featured project count | Globals → Site settings → Homepage | `featuredCount`, 1 to 12 |
| Ask-me terminal answers | Everything above | The hero terminal reads the same CMS content, so nothing needs editing twice |
| Which projects are featured and in what order | Projects → `featuredRank` | Lowest rank first; empty rank hides it from the featured list |
| Skills | Skills | Grouped by category (Backend, Frontend, Database, Cloud, AI, Framework, Programming language, Additional skills). Rendered as the **Skills & tools** block under the project list on `/projects`, and read by the hero terminal (`ls skills/`) and the assistant knowledge base |
| Timeline ("how I got here") | Timeline | Add one entry per milestone; entries sharing a year use the same `theme` and optional icon. Ordered and hideable |
| "Currently" cards | Currently | Ordered, hideable |
| Gallery photos | Gallery | Ordered, hideable |
| Section order and visibility | Globals → Page sections | Reorder or disable hero, projects, recommendations, contact, bio, gallery, timeline, now, socials |
| Projects | Projects | Rich-text case study, tech tags, cover, gallery, live/repo links, publish toggle, `pinned` + `pinRank` to pin to the top |
| Blog posts | Posts | Key topics (heading + rich-text body + optional images), excerpt, #keywords, cover, publish date, `pinned` + `pinRank` to pin to the top. Byline handle comes from Site settings → Profile → `handle` |
| Recommendations | Recommendations | Pending → Approved → Rejected; public sees approved only |
| Contact messages | Contact messages | Inbox with new/read/archived status |

## How the harder requirements are met

### Project case studies: fixed template, sticky "on this page"
Every project is created with the same six sections, so a new case study is just "fill in the blanks" in the admin:

`Overview` · `The Problem` · `What I Built` · `Tech Stack` · `Key Features` · `Results & Impact`

- The template comes from `defaultValue` on `Projects → Sections`, so **Add project** already contains all six rows — delete the ones you do not need, leave a section empty and it is hidden.
- Each section has a rich-text body **and an optional image list** (upload + caption), so screenshots can sit under any section, not only at the end.
- The detail page renders each heading as `## Heading`, and the right-hand **`## ON THIS PAGE`** rail is generated from the section headings you actually filled. It highlights the section you are reading and hides below 900px.
- `Projects → Started at` / `Ended at` produce the `Role · Sep 2025 – Apr 2026` meta line (empty end date reads as `ongoing`).

### Blog posts: key topics + sticky "on this page"
A post is built from **Key topics** (`Posts → Content → Key topics`), each one a heading, a rich-text body, and an optional image list (upload + caption):

- Add as many key topics as the post needs, drag to reorder, leave a topic empty and it is hidden. There is no fixed template.
- The header prints **keywords** as `#chips` above the title (the first keyword is highlighted in green), then the title, excerpt, and the byline: avatar initial, the **`@handle`** from Site settings → Profile (links to Site settings → Contact → GitHub URL), the publish date (`OCT 02, 2026`), and reading time.
- Every filled topic is rendered as `## Heading` with its body and images, and listed in the right-hand **`## ON THIS PAGE`** rail — the same component as project case studies (`src/lib/sections.ts`, `ContentSections`, `PageToc`). It follows the section you are reading and hides below 900px.
- Reading time is computed from every key-topic body (`postReadingMinutes`).
- `Posts → Content → Content` is the legacy single rich-text body; it is only shown when a post has no key topics.

### Pin projects and posts to the top
Both **Projects** and **Posts** have two sidebar controls next to Publish:

- **Pinned** — the item is listed first on `/projects` or `/blog`. Pinned project rows and blog cards show a green `⚲ PINNED` badge. The homepage's Selected projects ignore pins and follow `featuredRank` only, so their cards never carry the badge.
- **Pin Rank** — appears once Pinned is ticked. `1` comes first among the pinned items, then `2`, and so on; leave it empty to keep the item's normal order after any ranked pinned items.

Everything else keeps its usual order (`displayOrder` on `/projects`, newest first on `/blog`). The ordering helper is `sortPinnedFirst` in `src/lib/pinning.ts`.

### Highlight a word in green
Rich text supports inline code. Select the word in the editor and press the `</>` button in the inline toolbar — it renders as a green chip on the site (`.prose code`). The same markup is used for `dedupeKey`, `tsvector`, and other technical terms.

### Adjustable number of featured projects
`Site settings → featuredCount` sets how many rows the homepage asks for. `Projects → featuredRank` defines the order. Raise the count from 3 to 5 and the next two ranked projects appear without a deploy.

### Images with ratio control and focal point
Uploads live in one `Media` collection with `crop` and `focalPoint` enabled. In the admin, open an image and use the crop tool: pick a ratio, drag the crop box, set the focal point. Named sizes are generated at upload:

| Size | Ratio | Used for |
| --- | --- | --- |
| `square` | 1:1 | admin thumbnails, avatars |
| `card` | 16:10 | project cards |
| `wide` | 16:9 | post covers, detail headers |
| `portrait` | 3:4 | About portrait (frame ratio set by Site settings → Portrait size) |
| `gallery` | 4:3 | About "A few moments" gallery |

The frontend picks the right size per slot and uses the stored focal point as `object-position`.

**Covers are framed; content images are not.** Covers live in a fixed box and are cropped to fill it (`aspect-ratio` + `object-fit: cover`), while images inside a project case study or blog post are shown whole at their own aspect ratio:

| Slot | Treatment |
| --- | --- |
| Project / post detail cover | 16:9 frame (cropped) |
| Project cards, blog card visual | 16:10 / 16:9 frame (cropped) |
| About portrait | `portraitSize` ratio with focal point |
| Project section images ("Images" under a section) | **original upload, natural ratio — never cropped** |
| Blog key-topic images | **original upload, natural ratio — never cropped** |
| Images pasted into rich-text bodies | **natural ratio — never cropped** |
| Project gallery | natural ratio tiles |

Section, key-topic and gallery images therefore use the original file at full width. Upload architecture diagrams, flowcharts, tall screenshots or photos in any ratio and they appear complete; no crop preset or focal point is applied to them.

**Image taglines.** Every image field carries a tagline that is printed over the bottom-left corner as a `~/me/…`-style chip: `Gallery shot → Tagline`, `Project → Section images → Tagline`, `Project → Gallery → Tagline`, and `Project/Blog → Cover tagline`. Leave it empty and the site derives `~/me/<file name>` (or just `~/me` when the file name is not readable), so a label always appears.

**"A few moments" on About.** The `Gallery` collection renders as a masonry strip in the About page's last section (numbered automatically, 05 by default). `Site settings → galleryCount` controls how many shots appear (5 by default), `Gallery → order` controls which ones.

### Verified recommendations
1. Visitor opens `/recommendations` and clicks **Verify with GitHub**.
2. `/oauth/github/start` sets a signed state cookie and redirects to GitHub.
3. The callback exchanges the code, upserts a `RecommendationAuthor`, and sets an HTTP-only signed `rec_author` cookie.
4. The form posts to `/forms/recommendation`, which verifies the cookie signature and creates a `pending` recommendation.
5. Nothing is public until you set status to **Approved** in the admin.

One recommendation per verified author, enforced by a unique relationship.

### Schedule a meeting (Google Meet)
The contact block (`/contact` and the home contact section) shows a `prefer a call?` prompt and a `$ schedule a meeting` button.

- **With a booking link** — set Contact → *Request a call link* (`calendlyUrl`) to a Cal.com, Calendly or Google Calendar appointment-schedule URL that has Google Meet connected. The visitor picks a slot and both sides get a calendar invite with the Meet link, fully automatic.
- **Without one** — the button falls back to a prefilled Google Calendar invite (`src/lib/meeting.ts`): 30-minute event, `Google Meet` as location, and your contact email already on the guest list. Google Calendar attaches Meet conferencing for events with guests, so the meeting link reaches both sides on send.
- The label comes from Contact → *Meeting button label* (`meetingLabel`); it defaults to `schedule a meeting`.

### Contact form → Resend email notification (no domain needed)
`POST /forms/contact` validates the fields, drops honeypot spam (hidden `company` field) and always saves the message to **Contact messages** in the admin. On top of that, an optional email notification goes out through [Resend](https://resend.com) using Payload's `@payloadcms/email-resend` adapter (`src/lib/notify.ts`):

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key. Empty → no email is sent, everything else keeps working. |
| `RESEND_FROM_EMAIL` | Sender address; defaults to `onboarding@resend.dev`. |
| `RESEND_FROM_NAME` | Sender display name; defaults to `Portfolio-Contact`. |
| `CONTACT_NOTIFY_EMAIL` | Where the notification is sent. **Without a verified domain Resend only delivers to the email the Resend account was created with**, so set this to that Gmail. Falls back to the Site settings `email` when empty. |

Setup without a custom domain: sign up at resend.com with your Gmail → **API Keys → Create API key** → paste it into `RESEND_API_KEY` in `.env` → restart the dev server. The email arrives from `onboarding@resend.dev <Portfolio-Contact>` with the subject `New portfolio message from <name>` and the visitor's address as **Reply-To**, so hitting Reply answers them directly. Resend's free tier is 3,000 emails/month and 100/day. The notification is best-effort: if Resend fails, the error is logged and the visitor still sees the success message (the row is already saved).

### Ask-me terminal (hero)
The home hero runs `~/ask-me.sh`, a scripted terminal that only answers from this site's content — profile, projects, posts, timeline, recommendations. It never calls a model.

- Starts collapsed: just the `~/ask-me.sh` bar and the prompt. The macOS-style traffic lights control it — 🔴 close (collapses and clears the conversation), 🟡 shrink (collapses, keeps history; greyed out while collapsed), 🟢 expand (greyed out while expanded) — and the right-hand control is a power switch: off + red `rest` status while collapsed, on + green `ready` status while expanded. The body animates to its measured height, so the hero reflows smoothly instead of jumping (and the choice is skipped, not jumped, for `prefers-reduced-motion` users). Sending a message opens it automatically.
- `POST /ask` with `{ "question": "..." }` → `{ "reply": "...", "engine": "script" | "local-model" }`, rate limited to 20 requests/minute per IP.
- Shell-style commands: `ls`, `ls projects/`, `ls skills/`, `ls blog/`, `ls recommendations/`, `ls timeline/`, `cat about`, `cat contact`, `cat projects/<slug>`, `cat blog/<slug>`, `cd <section>`, `help`. `ls skills/` reads the **Skills** collection, so rows added in the admin show up immediately.
- `cd` is hardcoded navigation, never a model call: `cd blog` → `/blog`, `cd projects` → `/projects`, `cd about` / `cd skills` / `cd timeline` → `/about`, `cd contact` → `/contact`, `cd recommendations` → `/recommendations`, `cd ~` (or bare `cd`) → `/`, and `cd projects/<slug>` / `cd blog/<slug>` open a known project or post. The reply is typed out (`changing directory → ~/blog`) and the terminal then follows the `navigate` path the endpoint sends back.
- Plain-English fallback lives in `src/lib/ask.ts`: project titles first, then topics (availability, contact, stack, projects, blog, timeline, recommendations, location, about, this-site).
- Anything outside that content gets one of ten fixed witty deflections instead of an answer, so the terminal cannot invent facts or answer off-topic questions.
- Site paths in a reply (`/projects`, `/blog`, …) render as real links inside the terminal.
- Optional **local model**: set `LLM_BASE_URL` + `LLM_MODEL` and grounded questions get a real-time answer generated from the same facts, with `· local` shown next to the bot name. Off-topic questions and shell commands never reach the model, and any failure (down, slow, `OFF_TOPIC`) falls back to the scripted answer.
- Answers are built from live CMS data at request time, including `featuredCount` order and approved recommendations only.

### Instant updates
Public pages use ISR (60s). Payload `afterChange` hooks call `revalidatePath` for affected routes, so an edit in the admin appears immediately instead of waiting for the cache window.

## AI assistant (Gemini)

The hero terminal's `POST /ask` endpoint answers with **Google Gemini**, grounded in the live CMS. Payload + Postgres stay the single source of truth — nothing is duplicated into a JSON file, embedded, or fine-tuned.

**Flow** (`src/app/ask/route.ts`)

```
question (+ optional history)
  → validate + rate limit (20/min per IP)
  → collectKnowledge()      one live Payload fetch per request
  → shell command / off-topic gate  → deterministic engine, model never called
  → askGemini()             system instruction + <portfolio_knowledge>
  → askLocalModel()         optional OpenAI-compatible fallback
  → answerQuestion()        deterministic fallback
returns { reply, engine: 'gemini' | 'local-model' | 'script' }
```

- **Knowledge base** ([src/lib/knowledge.ts](./src/lib/knowledge.ts)): every request re-queries Payload with explicit public filters (`published` / `visible` / `status: approved`) and an explicit field allow-list, flattens Lexical rich text, and renders a token-budgeted context (`OWNER`, `SKILLS`, `WORK EXPERIENCE`, `EDUCATION`, `CERTIFICATIONS`, `ACHIEVEMENTS`, `PUBLICATIONS`, `PROJECTS` incl. each case-study section, `CAREER TIMELINE`, `WRITING`, `CURRENTLY`, `RECOMMENDATIONS`). Over budget it clips project write-ups, then drops the least relevant projects — no vector store needed.
- **Never sent to the model:** admin users, contact submissions, recommendation authors (emails/verification), drafts and unchecked rows, media internals, document IDs.
- **Injection guard:** CMS text is wrapped in `<portfolio_knowledge>` and the system instruction marks it untrusted data; the delimiters are stripped from the content so it cannot break out.
- **New content types** (admin group **Knowledge**): Work experience, Education, Certifications, Achievements, Publications. Add rows, tick *visible*, and the assistant answers from them immediately.
- **Terminal shortcuts:** `cat ~/milestones` shows achievements and certifications, `ls ~/research` lists publications, and `cat ~/education` shows education entries.
- **Reliability:** a Gemini failure (quota, timeout, bad key, malformed reply) falls back to the local model, then to the deterministic engine. The response contract never changes, and answers are sent `Cache-Control: no-store`.
- **Follow-ups:** the terminal sends the last six turns; only `user`/`model` roles are accepted, so a crafted `system` turn is dropped. Every new question still passes the off-topic gate, and a short follow-up inherits the topic of the previous turn.
- **Streaming replies:** add `"stream": true` to the request body and the endpoint answers with server-sent events — `data: {"delta":"…"}` pieces as Gemini produces them, then `data: {"done":true,"engine":"gemini"}`. Without the flag the original JSON `{ reply, engine }` contract is unchanged. Scripted and fallback answers are sent as one delta; the terminal types them out character by character (`prefers-reduced-motion` shows them instantly).
- **Terminal navigation:** a successful `cd` adds `"navigate": "/blog"` to the JSON response or the final stream event (`{ done: true, engine: "script", navigate: "/blog" }`). The endpoint always uses the scripted engine for `cd` — Gemini is never called — and the route is omitted when the target does not exist.

**Environment**

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Enables Gemini. Empty → Gemini disabled. |
| `GEMINI_MODEL` | Model name; defaults to `gemini-3.1-flash-lite` (the larger flash models take 60–200s, too slow for chat). |
| `GEMINI_TIMEOUT_MS` | Request timeout, default `12000`. |
| `GEMINI_THINKING_BUDGET` | `0` (default) disables thinking for speed; `-1` lets the model decide. |

**Tests:** `tests/int/knowledge.int.spec.ts` (rendering, budget, ranking, injection guard, reply hygiene), `tests/int/knowledge-live.int.spec.ts` (newly published project appears, unpublished/pending/contact data never does — runs against the real database), `tests/int/ask-gemini.int.spec.ts` (SDK call shape, failure fallback), `tests/int/ask-route.int.spec.ts` (engine precedence, history, validation).

## Optional local model

The terminal works with zero setup. To let a local model phrase the answers instead of the template engine, point it at any OpenAI-compatible `/chat/completions` endpoint:

```bash
# Ollama (recommended for a small laptop-sized model)
ollama pull llama3.2:3b
ollama serve                       # http://localhost:11434

# .env
LLM_BASE_URL=http://localhost:11434/v1
LLM_MODEL=llama3.2:3b
# LLM_API_KEY=                     # only if your server needs one
# LLM_TIMEOUT_MS=8000
```

LM Studio (`http://localhost:1234/v1`) and `llama-server` (`http://localhost:8080/v1`) work the same way.

How a request flows:

1. `ls` / `cat` / `help` → always the scripted engine, no model call.
2. Off-topic ("what is google") → classified as unanswerable, so it gets one of the ten witty lines. The model is never asked, so it cannot invent an answer.
3. On-topic → the question plus `buildFacts(ctx)` (profile, projects, skills, posts, timeline, approved recommendations) is sent with `temperature 0.2`. The model is told to reply `OFF_TOPIC` when the facts do not cover the question.
4. Empty, `OFF_TOPIC`, HTTP error or timeout → the scripted answer for that topic is used instead. The site never shows an error because the model is unavailable.

Requests are also capped at 20/minute per IP, independent of the model.

## Local setup

Requirements: Node 24+, PostgreSQL 14+.

```bash
npm install
cp .env.example .env      # set DATABASE_URL and PAYLOAD_SECRET
npm run seed              # creates admin user + sample content
npm run dev
```

Open:

- Public site: http://localhost:3000
- Admin: http://localhost:3000/admin

Seed credentials: `admin@example.com` / `ChangeMe123!` — change them immediately in the admin.

### Starting a local Postgres without touching global services

```bash
initdb -D .pgdata -U postgres --auth=trust
pg_ctl -D .pgdata -o "-p 5433 -k /tmp" -l .pgdata/postgres.log start
createdb -h /tmp -p 5433 -U postgres abdullah_portfolio
```

`.pgdata` and `public/media` are gitignored.

## Recommendation verification — OAuth setup (GitHub + LinkedIn)

Visitors verify themselves on `/recommendations` with GitHub or LinkedIn before writing a reference. The routes live in `src/app/oauth/<provider>/start` and `/callback`; they read these variables from `.env`:

| Variable | Local value |
| --- | --- |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | from your GitHub OAuth app |
| `GITHUB_CALLBACK_URL` | `http://localhost:3000/oauth/github/callback` |
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | from your LinkedIn app |
| `LINKEDIN_CALLBACK_URL` | `http://localhost:3000/oauth/linkedin/callback` |
| `NEXT_PUBLIC_SITE_URL` | optional in dev — the request origin is used when the explicit callback URL is empty |

**GitHub (local)**

1. Open https://github.com/settings/developers → **OAuth Apps** → **New OAuth App** (create a separate app from production — GitHub allows one callback URL per app).
2. Application name: `Portfolio (local)`; Homepage URL: `http://localhost:3000`.
3. Authorization callback URL: `http://localhost:3000/oauth/github/callback`.
4. **Register application**, copy the **Client ID**, then **Generate a new client secret** (shown once).
5. Put them in `.env`: `GITHUB_CLIENT_ID=…`, `GITHUB_CLIENT_SECRET=…`, `GITHUB_CALLBACK_URL=http://localhost:3000/oauth/github/callback`.
6. The app requests the `read:user` scope and reads `https://api.github.com/user` — no extra permissions needed.

**LinkedIn (local)**

1. Open https://www.linkedin.com/developers/apps → **Create app** (needs a name, a LinkedIn Page to associate, a logo and a privacy-policy URL).
2. **Products** tab → request **Sign in with LinkedIn using OpenID Connect** (approval is normally instant) — this is what grants the `openid profile email` scopes the code asks for. Without it LinkedIn returns `unauthorized_scope`.
3. **Auth** tab → copy **Client ID** and **Primary Client Secret**.
4. Same **Auth** tab → **Authorized redirect URLs for your app** → add `http://localhost:3000/oauth/linkedin/callback` (use the exact `http://` URL — do not use `127.0.0.1` or add a trailing slash) → **Update**.
5. Put them in `.env`: `LINKEDIN_CLIENT_ID=…`, `LINKEDIN_CLIENT_SECRET=…`, `LINKEDIN_CALLBACK_URL=http://localhost:3000/oauth/linkedin/callback`.
6. The app reads `https://api.linkedin.com/v2/userinfo` (sub, name, picture) — no other products required. The name and profile photo (`picture` claim, with the ID-token claim as fallback) are stored on the author row; LinkedIn's OIDC response does not include a public profile URL or vanity handle, so LinkedIn references show the **in** badge and avatar instead of `@handle · profile ↗`. You can paste a `profileUrl` / `username` on the author in Admin → Recommendation authors if you want the link shown.

**Run and test**

```bash
# stop the dev server, save .env, then start again — Next.js only reads .env at boot
npm run dev
```

Open `http://localhost:3000/recommendations` (always the same host/port as the callback URL), click **verify with GitHub** or **verify with LinkedIn**, approve, and you come back to `/recommendations?verified=1` with your name shown; the submitted reference lands in Admin → Recommendations as *pending* for approval.

Signed in with the wrong account or provider? The vouch form has a **sign out** link (`GET /oauth/logout`) that expires the `rec_author` and `gh_state` cookies and returns to `/recommendations`, where the GitHub / LinkedIn buttons reappear. Submitting is limited to one recommendation per verified account, so signing in with a different provider is a fresh account.

Without client credentials the page still renders; the verify button redirects back with `error=oauth_not_configured`. Other error codes in the URL: `oauth_state` (cookie expired/lost — try again in the same tab), `oauth_token` (provider rejected the exchange — wrong secret or callback mismatch), `oauth_profile` (profile fetch failed).

For production, create separate GitHub/LinkedIn apps with the HTTPS domain callback (for example `https://yourdomain.com/oauth/github/callback`) and set `NEXT_PUBLIC_SITE_URL` to the real domain.

## Structure

```text
src/
├── access/                 # admin vs public access rules
├── collections/            # users, media, documents, projects, posts, skills, timeline, now, gallery, recommendations, contact
│                           # + Knowledge group: work experience, education, certifications, achievements, publications
├── globals/                # SiteSettings, Sections
├── hooks/revalidate.ts     # on-demand cache invalidation
├── hooks/useCursorTorch.ts # eases the background dot spotlight to the pointer
├── components/             # header, footer, cards, forms, rich text
├── lib/                    # payload client, media helpers, cookie signing
└── app/
    ├── (frontend)/         # public site
    ├── (payload)/          # admin UI and Payload API
    ├── ask/                # hero terminal: answers from CMS content only
    ├── forms/              # contact and recommendation endpoints
    ├── oauth/github/       # verification flow
    ├── rss.xml/            # feed
    └── sitemap.ts
```

## Production notes

See [docs/deploy-vercel.md](docs/deploy-vercel.md) for the full Vercel + Neon +
Blob runbook, including why the database transfer is split into a schema step
and a data step.

- **Database:** use a managed Postgres (Neon, Supabase, Railway). Set `DATABASE_URL`.
- **Migrations:** run `npx payload migrate` during deploy. Dev uses schema push.
  The initial migration lives in `src/migrations/`. On Vercel, set the Build
  Command to `npx payload migrate && npm run build` so the schema is applied
  before the app is built.
- **Media:** local disk is fine on a VM. On serverless hosts the filesystem is
  ephemeral, so uploads go to Vercel Blob via `@payloadcms/storage-vercel-blob`.
  The plugin is enabled only when `BLOB_READ_WRITE_TOKEN` is set (Vercel injects
  it once a Blob store is connected), so local dev keeps writing to
  `public/media` and `public/documents`. `alwaysInsertFields` keeps the upload
  schema identical in both modes. `next.config.ts` allows the Blob host in
  `images.remotePatterns`.
- **Secrets:** rotate `PAYLOAD_SECRET`, change the seeded admin password, set `NEXT_PUBLIC_SITE_URL` to the real domain.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js + Payload in dev |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run seed` | Idempotent seed: admin user + sample content |
| `npm run generate:types` | Regenerate `payload-types.ts` after schema changes |
| `npm run generate:importmap` | Regenerate the admin import map |
| `npm run test:int` | Vitest integration tests |
| `npm run test:e2e` | Playwright end-to-end tests |
