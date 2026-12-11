# Coeso Offers Board (standalone)

A private offers board for Coeso: a login gate, a board of setter and closer
offers that members can read, and an admin dashboard where the owner posts
offers and hands out logins.

This is a **separate project** from the original offers board — its own
`package.json`, its own database, its own deployment at its own URL. coeso.biz
links to it as a menu tab.

## Access model

- **No sign-up.** There is no registration form anywhere. The login page tells
  visitors to contact Coeso's Owner on Discord (`a1rymn`) for access, and tells
  offer owners to do the same if they want their offers posted.
- **The owner is the admin.** The first admin account is seeded from
  `ADMIN_USERNAME` / `ADMIN_PASSWORD` on the first request, then stored hashed
  in the database.
- **Members read and apply.** The admin creates an account (`/admin` →
  Accounts) and gets a one-time password to send to that person. Members can
  open the board and apply to a single offer from its page; they cannot create
  or edit offers, or see other members' applications.
- **Nothing bypasses the gate.** `/offers` and `/offers/[id]` redirect to
  `/login` without a valid session, every read API requires a session, and
  every write API requires an admin. Disabling or deleting an account ends its
  access on the next request.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript, built for Cloudflare
  Workers with [OpenNext](https://opennext.js.org/cloudflare)
- Tailwind CSS 4
- SQLite on **Cloudflare D1**, bound as `DB` (one database per site
  environment). `next dev` uses the same binding through
  `initOpenNextCloudflareForDev`, so local and deployed behaviour match
- Sessions: HMAC-signed, `httpOnly`, `SameSite=Lax` cookie; passwords hashed
  with Web Crypto PBKDF2-SHA256 at 100,000 iterations (the Workers ceiling)

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SECRET
npm run dev                  # http://localhost:3000/login
```

`next dev` runs the app on the local D1 database from
`freebuff.wrangler.jsonc`; state lives under `.wrangler/`. The first request
creates the schema and the admin account. Set `SEED_DEMO_DATA=false` to start
with an empty board.

To exercise the exact Worker build (workerd + D1) before deploying:

```bash
npm run build
npx wrangler dev --config freebuff.wrangler.jsonc --persist-to /tmp/board-state
```

Sign in at `/login` with the admin credentials, then create member accounts
and post offers from `/admin`.

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_USERNAME` | yes | Username for the seeded owner account (default `admin`) |
| `ADMIN_PASSWORD` | yes | Password for the seeded owner account |
| `ADMIN_SECRET` | yes | Signing key for session cookies |
| `SEED_DEMO_DATA` | no | `false` disables the demo seed |
| `DISCORD_WEBHOOK_URL` | no | Discord webhook pinged on every new application (a value saved in `/admin` wins over this) |
| `DISCORD_MENTION` | no | Optional mention in the notification, e.g. `<@&123…>` |
| `RETENTION_DAYS` | no | Applicant retention window in days (default 365, min 30) |

`ADMIN_PASSWORD` only seeds the account when no admin exists. Later changes to
the environment do **not** reset a live password — use **Reset password** in
the dashboard, which issues a new one-time password.

The database is the platform-provided `DB` binding, so there is no connection
string to configure. Provision it once per site environment.

## Application notifications

When a signed-in member applies, `POST /api/offers/[id]/apply` posts one embed
to `DISCORD_WEBHOOK_URL` after the application is saved: member username,
email, Discord handle, hours per week, the offer with its pay and role, the
experience text and the optional message. The embed links back to `/admin`, so
the notification is one click from the review table.

Create it in Discord under **Server Settings → Integrations → Webhooks → New
Webhook**, then store the URL as a site secret on Freebuff Sites (or in
`.env.local` for local development). Add `DISCORD_MENTION` with a role/user
mention (`<@&123456789012345678>`) if you want the post to ping.

Delivery is best-effort by design: no webhook, a timeout (5s) or a Discord
error is logged and never blocks or fails the member's application. The `/admin`
applications section tells you whether a webhook is configured.

## Routes

| Route | Access |
| --- | --- |
| `/login` | public — sign in, owner contact notice |
| `/offers`, `/offers/[id]` | any signed-in account |
| `/admin` | admin — offers, accounts, applications |
| `/admin/offers/[id]` | admin — edit an offer |

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/api/auth/login` `{username,password}` | public |
| `POST` | `/api/auth/logout` | public |
| `GET` | `/api/offers` (`?all=1` for admin) | signed in |
| `POST` | `/api/offers` | admin |
| `PATCH` | `/api/offers/[id]` `{status}` or full offer | admin |
| `DELETE` | `/api/offers/[id]` | admin |
| `GET` | `/api/accounts` | admin |
| `POST` | `/api/accounts` `{username,role}` | admin |
| `PATCH` | `/api/accounts/[id]` `{action}` | admin |
| `DELETE` | `/api/accounts/[id]` | admin |
| `POST` | `/api/offers/[id]/apply` | signed in |
| `GET` | `/api/applications` | admin |
| `PATCH` | `/api/applications/[id]` `{status}` | admin |
| `GET` | `/api/health` | public — uptime probe, checks D1 |
| `GET`/`POST` | `/api/settings/discord` | admin — save the webhook (masked on read) |
| `POST` | `/api/backup/restore` `{backup,mode}` | admin — `merge` or `replace` |
| `GET`/`POST` | `/api/admin/retention` | admin — preview/purge old applications |
| `POST` | `/api/admin/seed-demo` | admin — realistic preview data (empty board only) |

`POST /api/accounts` and `PATCH … {action:"reset_password"}` return the new
plaintext password once, for the admin to forward. It is never stored in clear.

## Backups, retention and monitoring

- **Backups** are JSON snapshots of offers, applications and placements (never
  password hashes), written daily to R2 and downloadable from `/admin`.
  **Restore** lives under the applications section: `merge` adds what is
  missing, `replace` clears the board's content first. Accounts are never
  restored, so a restore can neither grant nor revoke a login.
- **Retention:** applications older than `RETENTION_DAYS` (default 365) that
  did not become a hire are pruned from `/admin` → Maintenance. The preview
  count is shown before anything is deleted.
- **Pruning of working data:** login lock counters are deleted a day after
  their last failure, the audit log keeps 90 days and at most 2,000 rows, and
  the Discord "already sent" id list keeps the newest 500. Pruning runs at most
  once an hour, from the write that creates the data, so no request waits on a
  sweep.
- **Monitoring:** `GET /api/health` returns `200 {ok,database,latencyMs}` when
  the Worker and D1 are both answering, `503` when D1 is not. Point an uptime
  monitor at it. Route errors render a readable page and log to the platform.
- **Smoke test:** `npm run smoke -- https://<origin>` checks the login page,
  the two redirects, the health probe, a static asset and the sign-in API
  against a real deployment. Read-only and credential-free.
- **Route test:** `npm run route-test -- http://127.0.0.1:8799` signs in as the
  admin and exercises the applications filters, sorting and paging, backup
  restore in merge and replace mode, and the retention preview and delete. It
  changes data, so it saves the board first and puts it back afterwards, and it
  refuses a non-loopback origin unless you add `--allow-remote`.
- **Audit log:** `/admin/audit` lists every admin mutation (offers,
  applications, placements, accounts, webhook, restore, retention).

## Live deployment

Hosted on **Freebuff Sites** (Cloudflare Workers + D1):

| Environment | URL |
| --- | --- |
| Production | https://coeso-offers-board-gzjzfv.freebuff.site |
| Preview | https://coeso-offers-board-gzjzfv-preview.freebuff.site |

Both are published. Production runs with `SEED_DEMO_DATA=false`, so the board
starts empty; preview keeps the demo offers for review.

### Redeploying

```bash
# 1. build the Worker bundle and manifest (writes freebuff-sites-build/)
npx opennextjs-cloudflare build \
  --config freebuff.wrangler.jsonc \
  --openNextConfigPath freebuff.open-next.config.ts

# 2. upload offers-board/freebuff-sites-build/manifest.json with the Sites
#    deployer, targeting preview first, then production
```

Each site environment has one D1 database bound as `DB`; deploys attach it
automatically. Secrets are set in the Sites panel (or with the Sites secret
tool) and survive redeploys: `ADMIN_USERNAME`, `ADMIN_PASSWORD`,
`ADMIN_SECRET`, and optionally `SEED_DEMO_DATA`.

The first request after deployment creates the schema and the owner account
from `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

## Add it to the coeso.biz menu

The board is its own deployment, so the menu entry is a plain link and no
rewrite is needed:

```html
<a href="https://<offers-board-url>/offers">Offers Board</a>
```

Concretely:

```html
<a href="https://coeso-offers-board-gzjzfv.freebuff.site/offers">Offers Board</a>
```

Because `/offers` is gated, visitors land on `/login` first. If you would
rather serve it on the main domain, add a rewrite in the coeso.biz project:

```json
{
  "rewrites": [
    { "source": "/offers", "destination": "https://<offers-board-url>/offers" },
    { "source": "/offers/:path*", "destination": "https://<offers-board-url>/offers/:path*" }
  ]
}
```

(The coeso.biz codebase is not part of this repository, so that menu entry has
to be changed in that project.)

## Data model

- `accounts` — username (unique, case-insensitive), scrypt password hash, role
  (`admin` / `viewer`), active flag, created_at, last_login_at
- `offers` — title, company, role type (setter/closer/both), commission, pay
  type, description, requirements, status (open/closed), featured, created_at
- `applications` — offer, member account (id + username, name cleared if the
  account is deleted), email, Discord, experience, hours per week, message,
  status (`new` / `reviewed`). The admin reads and reviews them on `/admin`;
  the applicant identity is taken from the session, never the request body.

Schema is created idempotently on first request (`CREATE TABLE IF NOT EXISTS`).
