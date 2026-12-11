
### Offers Board — Batch 1 design pass ✅

- **Card hierarchy:** commission is now the hero figure on each board card
  (display face, ember, its own bordered band), with the company monogram as the
  logo stand-in and a "New this week" badge for offers under seven days old.
  Extracted into `components/offer-card.tsx` so the card is one definition.
- **Login gate:** a blurred, non-interactive teaser of the board sits under the
  sign-in panel with a gradient scrim and a "the board is behind the door"
  overlay. The teaser is illustrative markup only — no board data is read for a
  signed-out visitor.
- **Consistent rhythm:** one `.eyebrow` label style, one card padding scale
  (`p-5 sm:p-6`), one section spacing scale across board, detail and applications.
- **Keyboard focus:** a single `:focus-visible` ring (ember, 2px, 2px offset) in
  `globals.css` covers every link, button and field; mouse users see no ring.
- **Skeletons:** `app/offers/loading.tsx` and `app/offers/[id]/loading.tsx` mirror
  the real layouts (hero, sticky filter bar, card grid, apply aside) so the swap
  to content does not jump. Shimmer is disabled under reduced-motion.
- **Empty states:** one `EmptyState` component. The board distinguishes "board is
  quiet" (no offers at all) from "no matches", and the applications page now uses
  the same shape with a CTA.
- **Mobile filters:** the search + role pills sit in a sticky bar under the header
  below `sm`, with a horizontally scrollable, scrollbar-free pill row; on wider
  screens it returns to normal flow. Active role carries `aria-current="page"`.
- **Checks:** `tsc --noEmit` clean; OpenNext build clean; new CSS classes present
  in the built stylesheet (`.monogram`, `.skeleton`, `:focus-visible`,
  `top-[61px]`, `.card-link`, `.eyebrow`). Preview (6 cards): 6 monograms, 6
  commission heroes, 3 new-this-week badges, 1 featured, filter empty state
  renders. Production: login teaser + CSS 200; board renders its empty state
  because production has no offers yet. No browser/screenshot review was done.

### Offers Board — Batch 2 interactivity pass ✅

- **Instant board:** the server sends the open offers once and
  `components/board-browser.tsx` filters, sorts and chips them in the browser —
  no round trip per keystroke. Search covers title, company, description,
  requirements and pay type; charts are multi-select chips for role and for every
  pay structure actually present on the board.
- **Sorting:** newest, biggest commission (first number in the commission string,
  so "18%" and "$900" order sensibly), oldest, company A–Z. Logic lives in
  `lib/board-filter.ts` as a pure function.
- **Shortlist:** ★ on each card writes to `localStorage` under
  `coeso.shortlist.offers`; the "★ Shortlisted · n" chip filters to it and
  unstarring from inside the filter removes the row immediately.
- **Compare:** up to three offers; a fixed tray at the bottom holds the
  selection and "Compare" opens a side-by-side table (role, commission, pay,
  posted, open/remove). The selection is stored under `coeso.compare.offers` so
  opening an offer and coming back does not clear it.
- **Apply form:** inline validation per field (email shape, Discord, a little
  experience detail, whole hours 1–80, message cap) with `aria-invalid`,
  `aria-describedby` and a focus jump to the first invalid field on submit. A
  draft is written to `coeso.apply.draft.<offerId>` on every keystroke, restored
  on return with a "Picked up where you left off" note and "Start over", and
  cleared on successful submit. Validation and draft normalization live in
  `lib/apply-fields.ts`.
- **Checks:** `tsc --noEmit` clean; OpenNext build clean; 26 pure-logic checks
  passed under Bun (search/role/pay/shortlist filters, four sort orders, pay
  option derivation, validation rules, draft normalization). Local workerd:
  board renders 6 cards each with shortlist + compare controls, sort select and
  chips; apply API still answers 400 for a bad email, 201 for a valid
  application, 409 for a repeat. Both environments deployed: preview shows the
  controls on 6 cards, production renders the filter bar and empty state (no
  offers yet).
- **Not verified:** the browser-only behaviour itself (keystroke filtering,
  localStorage persistence across a closed tab, the compare tray and the draft
  restore) — no browser automation was run, per the standing HTTP-only rule.

### Offers Board — admin responsiveness ✅

- **Toasts:** `components/toast.tsx` provides a `ToastProvider` mounted in the
  root layout and a `useToast()` hook. Success and error toasts stack bottom
  centre on phones and bottom right on desktop, auto-dismiss after 4.5s, and sit
  in an `aria-live="polite"` region with a dismiss button.
- **Optimistic offers:** the admin table is now `components/offers-table.tsx`.
  Close and Reopen flip the row's status immediately and roll back only if the
  PATCH fails; Delete removes the row first and restores it on failure. No
  `router.refresh()` anywhere in the table. `status-toggle.tsx` and
  `delete-button.tsx` are gone.
- **Optimistic applications:** the status select updates the moment it changes
  and reverts on failure, with a toast on success ("Moved to Shortlisted") and
  on error. Marking someone hired dispatches a `coeso:offer-closed` window event
  that the offers table listens for, so the offer shows as closed on the same
  page without a reload.
- **Copy for Discord:** `components/copy-application.tsx` formats an application
  as Discord markdown — member, `@handle` in backticks, email, offer and company,
  hours, status, received date, an Experience block and Notes when present — and
  copies it with `navigator.clipboard`, falling back to a hidden textarea. The
  toast confirms what was copied or says the clipboard was blocked.
- **Checks:** `tsc --noEmit` clean; OpenNext build clean; 14 formatter assertions
  passed under Bun (structure, handle formatting, offer/company line, status
  label, date, experience block, Notes only when present, name fallback, missing
  offer tolerated, no trailing newline). Local workerd: `/admin` renders 6 Close
  buttons, a Delete per offer, a Copy per application and the toast live region;
  PATCH status, close, reopen and DELETE all answer 200. Deployed to both
  environments; preview shows the Close buttons on 6 offers and Copy on its 2
  applications, production renders the toast region with its empty tables.
- **Not verified:** the real click-through (toast appearance, rollback on a
  forced network failure, clipboard contents in a browser) — HTTP and logic
  checks only, no browser automation.

### Offers Board — owner lockout recovery ✅

- **The gap:** the board has no sign-up and `seedAdmin()` only creates an admin
  when the table has none, so losing the admin password was permanent. There was
  no way back in short of editing D1 by hand.
- **`lib/admin-reset.ts`:** one narrow recovery path. `POST
  /api/auth/reset-admin` takes `{ token, password }`; the token must match
  `ADMIN_RESET_TOKEN` from the environment (minimum 32 characters, compared
  with SHA-256 + `timingSafeEqual`). With the variable unset the route answers
  `404 not_found`, so a normal deployment has no reset surface at all.
- **Single use:** on success the token's SHA-256 is written to a new `settings`
  table under `admin_reset_used`, and that exact token is refused with 409 from
  then on. A later reset needs a new token value. Nothing is stored in
  plaintext, logged or returned.
- **Which account:** `getRecoveryAdmin()` prefers the admin named by
  `ADMIN_USERNAME`, falling back to the oldest admin — and it includes
  *disabled* admins, since disabling the account is another way to lock out.
  A successful reset re-enables the account and sets the new password.
- **Responses:** `400 weak_password` (under 12 characters), `401
  invalid_token` (after a 400ms delay), `404 not_found` (feature off), `409
  already_used` / `no_admin`, `200 {ok, username}`. Every response is
  `cache-control: no-store`.
- **Checks:** `npm run typecheck` clean; OpenNext build clean. Local workerd
  against a real D1 binding (`wrangler dev`, `.dev.vars`, no browser): wrong
  token 401, short password 400, correct token 200, replay 409, new password
  logs in 200, old password 401. With a second admin disabling the first: reset
  returns `200 {username:"admin"}`, that account signs in again, `/admin` 200,
  and its `active` flag is back to 1. Rows and accounts created for the test
  were deleted; `.dev.vars` and both temp logs removed.
- **Not verified:** a real lockout on production (the recovery path was never
  exercised against the live admin, only locally with a throwaway admin), and
  no browser review.

### Offers Board — login form no longer fights the browser ✅

- **Symptom:** the owner reported "wrong credentials" while the server accepted
  the same strings (all three accounts returned 200 to the login API).
- **Cause class:** a stale saved password autofilled into the form. The password
  field asked for `current-password`, which invites the browser's password
  manager to inject an old value; the API then correctly rejects it.
- **Fix:** `components/login-form.tsx` now sets `autoComplete="off"` on the
  username and `autoComplete="new-password"` on the password, plus
  `autoCorrect="off"` / `spellCheck={false}`, so a browser does not fill either
  field. Board credentials are handed out by the owner, so autofill can only
  ever be wrong here.
- **Checks:** Next build clean; deployed production. `/login` HTML carries
  `autoComplete="off"` on `#login-username` and `autoComplete="new-password"` on
  `#login-password`. Admin password was rotated through the recovery endpoint
  (`200 {"ok":true,"username":"admin"}`, replay `409`), the new password signs
  in (`200`, `/admin` 200), and `.env.local` was updated to match. Not reviewed
  in a browser.

### Offers Board — members can be given passwords you can dictate ✅

- **Change:** `PATCH /api/accounts/:id` accepts an optional `password` on
  `reset_password` (8–200 chars; letters, numbers, dots, dashes or
  underscores, no spaces). Without it the route still generates a random
  password, so the admin page's Reset button is unchanged.
- **Live:** `jordan` and `sam` were both moved off random 14-character
  passwords to short dictated ones. `sam` had been deleted from production,
  so it was recreated as an active viewer and given the same style of
  password.
- **Checks:** typecheck clean; both accounts sign in (`200`, `role=viewer`),
  `/offers` 200, `/admin` 307, and each account's previous password now
  returns 401. A 5-character password is rejected with 400 before anything
  is hashed. Passwords are deliberately not recorded in this file.

### Offers Board — supplied Coeso logo in the header ✅

- **Asset:** `public/coeso-logo.png` — the supplied square render, trimmed to
  the wordmark, background keyed to transparency and recoloured to the board's
  paper tone, exported at 525×120 for a 20px-tall header slot.
- **Use:** `app/layout.tsx` renders it as a plain `<img>` (no image optimiser
  needed on Workers) with explicit width/height, replacing the typed COESO.
- **Checks:** typecheck clean; production `/login` serves the img tag and
  `/coeso-logo.png` returns 200 `image/png`. Not reviewed in a browser.

### Offers Board — sort control in the board's own palette ✅

- **Symptom:** the sort control was a native `<select>`, so the open menu was
  drawn by the OS: white panel, blue highlight, ignoring the dark board.
- **Fix:** `components/select-menu.tsx`, a listbox button + panel styled with
  the board's line/coal/paper/ember tokens, an ember chevron that flips when
  open, a hover/active row and an ember tick on the current choice.
- **Behaviour:** listbox roles, arrows, Home/End, Enter/Space to choose,
  Escape closes and returns focus, click outside closes, opens on the current
  value, scrolls the active row into view.
- **Checks:** typecheck clean; production `/offers` serves
  `aria-label="Sort offers: Newest first"` and no `<select id="board-sort">`.
  Keyboard and pointer behaviour not exercised in a browser.

### Offers Board — no more "ADMIN ADMIN" in the nav ✅

- **Symptom:** the nav showed the admin link and the signed-in username side
  by side, and the nav uppercases its items — so an admin account called
  `admin` read as two identical ADMINs.
- **Fix:** the admin link is now labelled "Control room", matching the page
  heading it opens, so the nav reads Control room · admin.
- **Checks:** typecheck clean; production `/offers` and `/admin` nav text is
  `Coeso Board My applications Control room admin Sign out` for an admin.

### Offers Board — applications can leave the database ✅

- **CSV export:** `GET /api/applications/export`, admin only, downloads every
  application (no row limit) with a UTF-8 BOM and CRLF so Excel opens it
  cleanly. Cells are quoted and a leading `=`, `+`, `-` or `@` is prefixed
  with an apostrophe so member text cannot act as a spreadsheet formula.
- **Backup:** `lib/backup.ts` snapshots offers, applications and accounts
  (no password hashes) as JSON into the site's R2 bucket, once a day at most,
  triggered when an admin opens `/admin`; the newest 14 are kept and older
  ones are pruned. `GET /api/backup` returns the same snapshot as a download
  for a copy off the platform, and also refreshes the stored one.
- **Infra:** R2 binding `FILES` provisioned for preview and production and
  attached by deploying.
- **Checks:** typecheck clean; production CSV returns 200 `text/csv` with the
  expected filename, BOM and header row; viewer and signed-out requests get
  401 on both routes; `/admin` shows the snapshot time; the JSON download
  parses with matching counts and contains no `pbkdf2` hash.

### Offers Board — one application per member per offer, enforced ✅

- **Before:** the apply route checked for an existing application and the
  offer page swapped the form for "Application received", but two tabs
  submitting at once could both pass the check and insert two rows.
- **Now:** a partial unique index on `(offer_id, account_id)` is the real
  guard. `createApplication` returns null when the index rejects the row and
  the route answers `409 already_applied`, the same message the pre-check
  gives, so a double submit is indistinguishable from a late second attempt.
- **Existing data:** duplicates are collapsed onto the earliest application
  once, recorded under the `applications_unique_v1` settings key, before the
  index is created.
- **Copy:** the offer page's applied panel now links to My applications and
  states the one-application rule.
- **Checks:** typecheck clean. On production, with throwaway offers and a
  viewer: sequential second apply 409, two simultaneous applies gave one 201
  and one 409, the offer page showed the applied state with no form. Test
  offers were deleted afterwards and the board is back to its prior state
  (0 applications, CSV 0 rows).

### Offers Board — applied state, per-offer counts, one dropdown everywhere ✅

- **Board:** offer cards show a `✓ Applied` chip when the member already has
  an application for that offer. The page loads the member's applied offer ids
  in one query and passes them to the browser component.
- **Admin:** the offers table gains an Applications column (per-offer count,
  `—` when zero) from a single grouped query.
- **UI:** the three remaining native selects (offer role type, account access,
  application status) now use `SelectMenu`, so no OS-drawn popup is left.
  The component grew a `bare` compact trigger and a `disabled` state, and the
  two form selects keep submitting through hidden inputs.
- **Loading:** `PageSkeleton` plus `loading.tsx` for `/offers`, `/admin` and
  `/applications`, so a slow D1 read shows the page shape instead of a blank.
- **Checks:** typecheck clean; on production a throwaway offer and application
  produced the applied chip on the board, `Applications` column with count 1,
  and 3 listbox controls + the hidden role input on `/admin`. Test offer
  deleted afterwards; the board is back to its prior state.

### Offers Board — prove the Discord webhook actually delivers ✅

- **Why:** notifications are deliberately best-effort, so a wrong or expired
  webhook URL fails silently — an application is saved and nobody is pinged.
- **Added:** `POST /api/notify/test`, admin only, posts one message to the
  configured webhook and returns only Discord's status code (the URL is never
  returned or logged). A "Send test ping" control next to the Discord line
  on `/admin` calls it.
- **Checks:** typecheck clean; deployed to production. DISCORD_WEBHOOK_URL is
  still unset on the site, so the control is hidden until the secret exists.

### Offers Board — C monogram favicon and app icon ✅

- **Built from the brand file, not a substitute font:** the first glyph of the
  supplied wordmark is cropped at native resolution (202×226), keyed to alpha
  and composited onto a square tile in the render's own charcoal (`#25333A`)
  with the paper cream (`#F3EFE6`) for the letter.
- **Files:** `src/app/icon.png` (512×512) and `src/app/apple-icon.png`
  (180×180), which Next serves at `/icon.png` and `/apple-icon.png`.
- **Checks:** typecheck clean; production serves both (200, `image/png`, 39,825
  and 6,798 bytes) and the head carries
  `<link rel="icon" ... sizes="512x512">` plus the apple-touch-icon link.

### Offers Board — SelectMenu tightened, phone-width panel verified ✅

- **State and effects:** opening now sets the highlighted row directly (`openMenu()`), which removes the effect that re-synced it from `value`/`options` on every prop change. `close()` lost its never-used `focusTrigger` argument, and the selected row is derived once (`selectedIndex`) instead of being searched for on each render.
- **Rows are listbox options, not buttons:** `role="option"` divs keep DOM focus on the panel, so Tab leaves the menu from the trigger instead of landing on a row that is about to unmount, and the arrow keys keep working after a click.
- **Panel measured against the deployed stylesheet:** 375px — 240px wide, left edge 98px, right 338px, all four corners hit-test to the panel; 320px — left edge 43px, still inside the viewport. The sticky bar declares no `overflow`, and nothing between the panel and `<html>` clips, so the open list paints over the cards below it. The bar’s `z-10` stacking context stays under the header’s `z-20`, but the panel only opens downward and never reaches the header.
- **Found while checking, not fixed:** `/offers` never leaves its `Loading…` skeleton in a browser. The streamed board sits hidden in `<div hidden id="S:0">` and the route-level loading UI is never replaced, while the same HTML arrives complete over curl in 8s — so it is client-side.
- **Checks:** `bun run typecheck` clean. Not deployed.

### Offers Board — hero takes the empty space, keeps the palette ✅

- **The top of the board is now a section, not a title:** warm radial light and a hairline grid fading out behind the headline, an invite / vetted / open-roles pill row, three accent-topped stat tiles (open offers in ember, the rest in paper, each with a footnote), and a live “newest on the board” card that links to the newest open offer with its commission set in ember.
- **New band under it:** three hairline-divided coal cells — See the real split / Apply in a minute / One answer, tracked — so the fold is not just padding between the stats and the filters.
- **Mobile fixes found while checking:** the “Applications” label overflowed a 3-up tile at 390px, so the tiles collapse to label-left / number-right rows; and the featured card truncated “18% of contract value…” next to the CTA, so the commission now sits on its own line with the CTA beneath it.
- **Colour stays inside the brand:** ember on ink/coal/line with paper type, no new hues. The live dot gets a slow `.pulse-dot` halo in `globals.css`, switched off under `prefers-reduced-motion`.
- **Checks:** `bun run build` and typecheck clean. Harness against the built stylesheet — 1280px: three 185px tiles, labels above numbers, footnotes visible; 390px: single column, labels fit, commission renders in full, no horizontal overflow at either width. Not deployed.

### Offers Board — optional closing date, stale offers flagged on /admin ✅

- **Optional closing day:** the offer form gains a `type="date"` field, stored as a new `closes_at TEXT` column (`YYYY-MM-DD`, compared as a UTC calendar day) that `migrate()` adds to existing databases. Left blank it stays `NULL`, which means no deadline, exactly as before.
- **One gate instead of a sweep:** `isTakingApplications(offer)` is `status === "open" && (!closes_at || closes_at >= todayIso())`. The board list, board stats, the apply route and the detail page all call it, so a passed closing day stops collecting applications immediately — no background job, and `status` is not flipped behind the reader's back. `open`/`closed` stays the recorded truth and the existing Close button still works.
- **What a reader sees:** the detail page lists “Applications close <date>” among its facts, then switches to the Closed pill and “Applications closed on <date>.” once the day has gone; a submit against a passed date returns 409 `closed`; the admin table tags each row `closes <date>` or an ember `date passed`.
- **/admin “Needs attention”:** a live list of open offers past their closing day, plus open offers listed more than 14 days with no closing date — each with the reason it needs a decision and an Edit link.
- **Checks:** `bun run typecheck` and `bun run build` clean. Not deployed, so the column reaches production on the next deploy.

### Offers Board — one-off Discord catch-up for unread applications ✅

- **Why:** notifications were switched on after Jordan's application had already landed, so the only record was a row in `/admin` that had never produced a ping. This is the backfill for everything that arrived while the webhook was unset.
- **One button, no new flow:** `/admin` grows a “Push N unread to Discord” link next to the existing test ping, shown only when a webhook is configured and something is unread. It posts each still-`new` application as the same embed a live application produces — same fields, same role mention when one is set, with a line saying it was recovered from before notifications were on. Nothing on the apply path changed.
- **Press it twice safely:** every application Discord has seen is recorded under the `discord_notified_v1` setting, by the live notify and by the backfill alike, so a second click only retries what failed and reports “N already sent” rather than duplicating cards.
- **Server side:** `pushUnreadApplications()` in `notify.ts` walks `listUnreadApplications()` (the new store query for `status = 'new'`) and reports sent / skipped / failed; `POST /api/notify/backfill` is admin-only and answers 400 `not_configured` when there is no webhook, so a misconfigured deployment says so instead of failing silently.
- **Checks:** `bun run typecheck` and `bun run build` clean, with `/api/notify/backfill` in the route list. Not exercised against Discord — there is no webhook value in this deployment yet, so the button cannot be pressed until one is set.

### Offers Board — the board actually appears; dead segment skeletons removed ✅

- **Symptom:** every signed-in page sat on its skeleton forever. The server was fine — `/offers` returned 22 KB of real board HTML in about 4 s, none of it visible.
- **Cause, straight from the markup:** with a `loading.tsx`, Next 16 streamed the page into `<div hidden id="S:0">`, spliced the content in with `$RS("S:1","P:1")`, and closed the document with a single `$RC("B:0","S:0")`. React's inline reveal runtime only swaps content once it is holding **two** completed boundaries (`2===$RB.length`), and the second one never arrived because the segment had already been delivered through the `$RS` path. `$RV` was therefore never scheduled, `S:0` kept its `hidden` attribute, and the skeleton stayed on screen. `/login`, the one route with no `loading.tsx`, had no hidden boundary and always worked — which is what pointed at the loading files.
- **Fix:** deleted the four segment loading files (`/offers`, `/offers/[id]`, `/admin`, `/applications`) and the now-unused `PageSkeleton`. Each route renders inline again: no hidden boundary, no `$RC`, content in the first response.
- **Verified on production in a browser:** `/offers` paints the hero, stat tiles, featured card and the board card; `/applications` lists the signed-in member's application; an offer detail page shows its facts and apply card. `/admin` returns the control room (no “Needs attention” yet — the only open offer is a day old, which is correct), and no route emits a hidden boundary any more.
- **Trade-off:** pages now wait ~4 s on D1 before the first byte instead of painting a skeleton first. That skeleton was unobtainable while the reveal was broken, and a delayed board beats one that never appears.

### Offers Board — the status menu escapes the applications table ✅

- **Symptom:** the compact status listbox in the admin applications table was clipped by the table's `overflow-x-auto` wrapper, so opening it on a lower row showed a sliver of the panel and no way to reach the choices.
- **Fix:** `SelectMenu` gained an opt-in `portal` prop. With it, the panel is rendered through `createPortal` onto `<body>` at `position: fixed`, anchored to the trigger's rect (right-aligned, clamped to the viewport, and flipped above the trigger when there is no room below). `ApplicationStatus` passes it; nothing else does, so the sort menu in the sticky filter bar keeps its in-place `absolute` panel.
- **Behaviour kept:** the same pointerdown-outside, Escape, Tab and arrow handling. Outside-click also treats the portal panel as inside, so choosing a row still works; a scroll of the page or the table closes the panel rather than leaving it floating, and a resize re-anchors it.
- **Verified on production in the browser:** the panel is a child of `<body>`, `position: fixed`, and its box (336–490 px) runs past the table container (bottom 358) yet sits fully inside the viewport; hit-testing the middle of the panel lands on the “Shortlisted” option. Choosing “New” closed it and left the status unchanged. On `/offers`, the sort menu still renders `absolute` inside its own trigger wrapper, right-aligned and 240 px wide, exactly as before. Typecheck and build clean.

### Offers Board — the status menu opens in place, inside the table ✅

- **Symptom (again):** the status listbox in the admin applications table is inside an `overflow-x-auto` wrapper, which clips on both axes, so a panel hanging below the last rows was cut off.
- **Fix:** the option is now `pinned` rather than portalled. The panel stays in the table's own markup — inside the `<td>`, inside the scroller — but is laid out with `position: fixed` against the viewport, which an ancestor's `overflow` cannot clip, and it is anchored to the trigger's rect exactly as before (right-aligned, clamped to the viewport, flipped above when the room below runs out).
- **Look unchanged:** same background, border, radius, shadow, 176 px width and 8 px gap under the trigger; only the containing block moved. The sort menu in the filter bar still opts out and renders its 240 px `absolute` panel inside its own wrapper.
- **Verified on production in the browser:** the open panel reports `insideTable: true`, `insideScroller: true`, `parentElement !== document.body`, `position: fixed`, 176 px wide. Its box runs 336–490 px while the scroller ends at 358 — it crosses the clip line and is still fully inside the viewport, and hit-testing the middle of it lands on the “Shortlisted” option. `/offers` sort menu: `absolute`, inside its wrapper, 240 px, right-aligned. Typecheck and build clean.

### Offers Board — the accent palette is now the logo's ivory on slate ✅

- **Sampled the supplied logo:** `#25333a` behind the wordmark, `#e5dece` in the letters — 96% of the image is that one slate. The icons already sat on `#25333a`, so the board was the odd one out with its `#ff5a1f` orange.
- **Tokens (`globals.css`):** ink `#25333a` (the logo's own background), coal `#2d3a41`, line `#3f4d54`, paper `#ded7c6`, mute `#a2adaf`, and the accent `--color-ember` is now the logo ivory lifted to `#f2ecdd` so links, labels, pills and the primary button still lead the body text.
- **No orange left anywhere:** the hero's glow, hairline grid, stat-tile tops and featured-card wash (three inline `rgba(255,90,31,…)` gradients), the checkbox accent in the offer form, the listbox surface in `SelectMenu`, the button/pill hover borders, the inset field background and the Discord embed stripe (`0xf2ecdd`) all moved to the logo palette.
- **Contrast, measured:** paper on ink 9.08:1, accent on ink 11.04:1, ink on accent 11.04:1, mute on ink 5.66:1, mute on card 5.09:1 — AA everywhere, AAA for body and accent.
- **Checked:** `bun run typecheck` and `bun run build` clean, and a harness rendered against the compiled stylesheet shows the hero, pills, both buttons, cards, monogram, field and listbox in the new palette.

### Offers Board — a hairline progress bar while a route loads ✅

- **Why:** the segment `loading.tsx` files are gone (this runtime never reveals their boundary), so clicking a board link left the old page sitting inert for the 2–5 s D1 takes to answer, with no way to tell the click had registered.
- **`NavProgress`** (client, mounted in the root layout, above the header): one capture-phase click listener on the document tracks same-origin, same-tab links that would change the pathname — hash links, downloads, `target="_blank"`, modifier-clicks and external URLs are ignored. The bar appears only after 150 ms so a prefetched route never flashes it, is cleared the moment `usePathname()` changes, and has a 12 s safety stop in case a navigation never lands. Under `prefers-reduced-motion` it is a static full-width bar instead of the sweeping one.
- **Nothing else needed a spinner:** every mutating action already reports its own state — “Sending…”, “Saving…”, “Creating…”, “Pushing…”, the test ping, the row busy flags and the disabled status menu.
- **Verified on production in the browser:** a hydration marker survived the click, so the route change is client-side as intended; `.nav-progress` was present 150 ms after clicking Board from `/applications` (the route took seconds), and it was gone with the “Offers worth closing.” heading once the navigation landed.

### Offers Board — /offers streams its hero, the board fills in behind Suspense ✅

- **Shell first:** the page now awaits only `boardStats()` — the hero, its pills and the three stat tiles render from that. The offer list is started as a promise and never awaited by the shell, so the first flush carries the headline at byte 3.3 KB instead of the whole page.
- **Two in-page boundaries:** the “Newest on the board” card and the filter row plus board cards are separate `<Suspense>` sections that await the shared list. Each has a fallback shaped like what replaces it (`FeaturedSkeleton`, `BoardSkeleton`, using the existing `.skeleton` sweep), so the hero does not jump when they land.
- **Why not `loading.tsx`:** that is a route-segment boundary, and this runtime streams it as a segment splice; an explicit in-page boundary is a plain React suspense, which emits the ordinary `<template id="B:n">` / `<div hidden id="S:n">` / `$RC("B:n","S:n")` pair. The deployed HTML now has two boundaries, two `$RC` calls and no `$RS` splice.
- **Measured:** steady-state TTFB 0.55–0.87 s (3.4 s only on the first request after a deploy), full page ~1.0 s.
- **Verified in a visible browser:** `$RT` set, `$RB` emptied, both hidden boundary divs gone, 0 skeletons left, the featured card reading “High-ticket closer — B2B SaaS”, the board article and its search box present.
- **Test-environment note worth keeping:** a tab that is not composited (`document.visibilityState === "hidden"`, which is what the automation browser reports until it is forced to paint) never fires `requestAnimationFrame`, and React schedules its reveal through `requestAnimationFrame`. In that state the content stays in its hidden boundary and only the skeleton is visible — the exact symptom reported earlier. Recording the tab made it visible, the frame ran, and React revealed everything on its own.

### Offers Board — prepare-and-deploy in one pass on Windows ✅

- **Symptom:** every `sites_prepare_next` died at "Preparation failed at seeding the local preview cache" with `SQLITE_CANTOPEN`, so each deploy needed a hand-run build first.
- **Cause:** not Miniflare's config and not the generated wrangler file. SQLite, and therefore the Workers runtime, cannot open a path of 260 characters or more. Wrangler keeps local state at `<dir of the wrangler config>/.wrangler/state`, and Miniflare's D1 store adds `v3/d1/miniflare-D1DatabaseObject/<64 hex>.sqlite-wal`. The workspace root here is 177 characters, the app 190, so that file lands around 315.
- **Proof:** a sweep of `--persist-to` roots showed a straight line at MAX_PATH — pass with the deepest file at 240, fail at 260, 270, 280, 300, 340. The identical `d1 execute` command passes against a short root, so the database, config and version are all fine.
- **Fix:** `scripts/wrangler-state-link.mjs`, run by both `build` and `dev`, points `.wrangler` at `%TEMP%\coeso-offers-board-wrangler` through a directory junction. Windows canonicalises a path as it walks the junction, so the runtime opens a ~145-character path while wrangler keeps using its own unchanged one. It is a no-op off Windows and when the state already fits, and it moves any existing local state rather than dropping it.
- **Result:** `sites_prepare_next` completes in one pass — "Successfully populated cache with 3 entries", no `SQLITE_CANTOPEN`, manifest written — and `next dev` gets the same repair, since it failed on the same open.
- **Why it lives in the project:** the seeding step has no persist override to set (wrangler resolves the state dir from the config location and ignores every config key), and the workspace path is not ours to shorten; linking the one directory is the only lever a project has.

### Offers Board — a member profile page behind your own name ✅

- **New page:** `/profile`. The username in the header (the "Jordan" tab) now links to it, on every screen size — it used to be hidden on narrow ones, which would have left mobile members with no way in.
- **What it shows:** a summary card with the monogram, name, headline, location, member-since date, skill pills, a bio block, the experience lines and buttons for a Loom and a website. Above them a profile-strength bar counts the eight details and names the ones still missing, so "enhance your profile" has something to point at.
- **What he can add:** name, headline, location, bio, experience (one role per line), skills (comma separated), a Loom link and a website. Everything is optional and re-saveable; the form is the same card style as the rest of the board.
- **Storage:** a `profiles` table keyed by `account_id`, created by the existing bootstrap, so a live database picks it up on its first request. The row is written only for the signed-in account — `PATCH /api/profile` takes the id from the session and never from the body, so one member cannot edit another's profile.
- **Validation:** `profileInput` caps every field (bio 1200, experience 3000, skills 300), and links accept `loom.com/share/abc` without a scheme — `https://` is added — while anything that still is not a host is refused with the field named in the error.
- **Checked:** typecheck and `bun run build` are clean (the new route appears as `ƒ /profile`), and against the local D1 a real login, a save and a reload showed the headline, skill pills, experience line and Loom button rendered from the saved row; signed out the page redirects to `/login` (307) and an unauthenticated save is refused (401).

### Offers Board — the applicant's profile sits on the applications table ✅

- **Where:** the Member column of `/admin` now carries the applicant's profile under their name — headline, `@username · location`, up to eight skill pills, a three-line bio, and Loom / website links. Nothing is replaced: the application's own name, note, email, Discord, offer and hours stay where they were.
- **Read path:** `listApplications()` gained a `LEFT JOIN profiles p ON p.account_id = a.account_id`, so the table still fills from one query and no per-row profile fetch is needed. Applications from before member accounts have no account and read "No member account"; members who never filled a profile read "No profile filled in".
- **Read-only:** the owner cannot edit a member's profile from here — `profiles` is written only by `PATCH /api/profile` for the signed-in account.
- **Checked:** the join was run against an in-memory database with one profiled member and one guest application (aliases arrive as expected, the guest's profile columns are null); `bun run typecheck` and `bun run build` are clean. No browser review of the admin table was done.

### Offers Board — a deeper palette and a lit surface everywhere ✅

- **Same theme, more of it:** the logo's slate and ivory stay the base. Two tones joined them in `@theme` — `sand` (#c3b9a2), the warm midpoint between paper and ember, and `sage` (#a4bdad), the one cool note, kept low-chroma and used only for "yes" (applied, hired, live, a successful toast). Depth now has named steps: `ink-deep` (#1b262c) for wells and fields, `coal-soft` (#36434b) for raised/hovered surfaces, `line-bright` (#56656d) for hovered borders, `ember-deep` for the primary button's foot.
- **Light, not just colour:** the body carries three soft radial washes (warm from the top, sage from the upper right, deep slate lower left) over the flat ink; cards get a lit top edge and a warm gradient, stat tiles get a corner glow plus a tone-coloured hairline (ember for live counts, sage for new, sand for totals), and the primary button is a warm gradient with a soft cast shadow instead of a flat fill.
- **Gradient type:** the accent word in the two headlines ("closing.", "only.") and the commission figure on each card now use `.text-warm`, an ivory→sand gradient clipped to the text, so the accent reads as light rather than a flat colour.
- **Header:** the nav moved into `components/site-nav.tsx` (client, so it can read the pathname): the current page keeps a warm underline, links reveal one on hover, and the sticky header gained a fading ember hairline along its bottom edge. The footer got a matching hairline.
- **Details:** fields are wells with an inset shadow and a warm focus glow; pills tint warm on hover and `.pill-sage` marks positive states; the select menu and toasts use the new tokens instead of the old hard-coded hexes; the applications timeline draws its own connector line and colours the reached step ember; scrollbars follow the palette on pointer devices.
- **Kept as-is:** every measurement, layout and piece of copy, and all motion still stops under `prefers-reduced-motion`.
- **Checked:** `bun run typecheck` and `bun run build` clean; the built stylesheet contains `.text-warm`, `.stat-tile` (with both tone rules), `.nav-link`, `.pill-sage`, `.header-sheen`, `.bg-sage`, `.bg-coal-soft` and `.bg-ink-deep`, and the new tokens resolve to their hex fallbacks. No browser or screenshot review was done.
### Placement ledger + Results ✅

- **Schema:** new `placements` table, one row per application (unique
  `application_id`), money stored as integer cents and `still_in_role` as 0/1.
  It cascades with the application and the offer, and the existing bootstrap
  creates it on first request.
- **Record on hire:** moving an application to hired opens a placement row
  under it (`components/placement-editor.tsx`) for commission earned,
  contract value, start date and still-in-role. Saving is admin-only
  (`POST /api/placements`) and refused unless the application is hired.
- **Results:** `/results` for signed-in members: placements, combined
  commission, contract value and the still-in-role count, plus the ledger
  table. It reads only placements and the offer title/company — no member
  identity is selected or rendered.
- **Checks:** `tsc --noEmit` clean; `/results` signed out → 307 `/login`;
  `POST /api/placements` signed out → 401; signed-in `/results` and
  `/admin` 200 with the new table queried locally (empty state). No hired
  application exists in local dev, so the editor form and save path were not
  exercised. No browser/screenshot review was done.

### Discord notifier ready to switch on + weekly digest ✅

- **What it needs:** only `DISCORD_WEBHOOK_URL`. No other secret, no cron
  and no extra binding. `DISCORD_MENTION` stays optional and only prepends
  a role ping to the new-application message (the digest never pings). On
  Freebuff Sites the webhook goes in Sites → Secrets for Preview and
  Production and needs a redeploy so the Worker receives it; locally it
  belongs in `offers-board/.env`, never `.dev.vars` (which stops Wrangler
  reading `.env`).
- **Weekly digest:** `sendWeeklyDigest()` in `lib/notify.ts` posts one embed
  of open offers plus applications still awaiting a reply (`new`/`reviewing`):
  counts, oldest wait and up to six open offers. It records its send time in
  `settings` (`discord_digest_v1`), so the Control room asking on every
  visit still sends at most once a week; a failed post leaves the marker so
  the next visit retries. The digest carries no member name or contact.
- **Manual:** `POST /api/notify/digest` (admin only) forces one for testing,
  behind the Send weekly digest button in the Control room beside a line
  saying when it last went out.
- **Checked:** `tsc --noEmit` clean. Against a local fake webhook: the first
  admin visit sent the digest once (six open offers, zero waiting, expected
  fields, no `@` or member data); a second visit sent nothing and showed
  the last-sent time; the manual button posted a second digest and returned
  `{sent:true, openOffers:6, waiting:0}`. The fake webhook was set only in
  the shell for the test; `.env.local` and the weekly marker were cleaned
  up afterwards.
- **Not checked:** nothing was posted to a real Discord webhook (none is set)
  and no deploy was run.

### Admin ageing check at 1440 and 390 ✅

- **Checked with temporary data** (two stale offers, four applications, one
  hired, a throwaway admin): the Waiting column reads today / 2 / 9 / 12 / 34
  days; Newest and Oldest switch the order 34 → 2, the active one is ember
  with `aria-current="page"`; Needs attention combines 3 stale offers + 2
  waiting applications = 5, and leaves shortlisted and hired out.
- **Fixed at 390:** the header nav overflowed the viewport (body was 608px
  wide) and cut off Results, the username and Sign out. The links now
  collapse into a menu button below `sm`, the username stays on the bar, and
  body width is 380px. The two Applications downloads now wrap as one group,
  and the placement row keeps its content stuck to the left (max
  `100vw - 6rem`) so Record placement is reachable without sideways
  scrolling.
- **Limitation:** client components do not hydrate in this dev preview (the
  HMR websocket fails with ERR_INVALID_HTTP_RESPONSE and the buttons carry
  no React fiber), so the new menu button and the placement form could not
  be exercised interactively; they are checked statically only. The sort
  links are plain anchors and were clicked for real.
- **Temporary data removed** (0 seeded accounts, applications and offers
  remain), screenshots deleted, and `tsc --noEmit` is clean.

### Offer pagination ✅

- **Removed the silent cap:** `listOffers` no longer ends at `LIMIT 200`,
  so an older offer cannot drop off the board or the admin table.
- **The board pages its grid** (12 per page) after the search, role, pay,
  shortlist and sort filters, with Previous / Next and "Showing 1–12 of
  N offers"; changing any filter goes back to page 1.
- **The admin offers table pages too** (10 rows, Previous / Next,
  "Page 1 of 3"), and deleting the last row on a page clamps it back.
- **Checked with 15 temporary offers + a throwaway admin** via a re-run of
  the local seed script: board shows 12 cards and "Showing 1–12 of 21
  offers / Page 1 of 2", admin shows 10 rows / "Page 1 of 3"; the pager
  fits 390 (page width 380) and 1440. Seed rows, account, screenshots and
  temp scripts removed afterwards.
- **Limitation:** the client pager buttons could not be clicked in this dev
  preview because client components do not hydrate here (HMR websocket
  ERR_INVALID_HTTP_RESPONSE, no React fiber); the markup and page maths
  are checked statically, and `tsc --noEmit` is clean.

### Applications stack on a phone ✅

- **No sideways scrolling at 390:** the nine-column applications table
  becomes one labelled block per application below `md` (Member, Email,
  Discord, Offer, Hours / week, Received, Waiting, Status, Actions), so
  every column and action is readable without a horizontal scroll; the
  wide table is unchanged from `md` up.
- **One grid overflow fixed:** the Needs attention lists used an auto grid
  track, which a long name widened past the phone (page 403px); they are
  now `grid-cols-1`, so the page stays 380px.
- **The placement row stacks too:** the record/edit placement row and form
  became blocks on a phone (sticky/max-width only from `md`), so the
  button and fields fit without scrolling.
- **Checked with a temporary hired application + placement + a waiting one**
  via a throwaway admin: at 390 the applications section has no horizontal
  scroll (wrapper 338 = 338) and the page is 380 wide; at 1440 the table
  is a real table again (thead visible, 1040px min). Temporary rows,
  account, screenshots and scripts removed; `tsc --noEmit` clean.
- **Limitation:** no clicking of the status menu or placement form in this
  dev preview — client components still do not hydrate here (HMR websocket
  ERR_INVALID_HTTP_RESPONSE, no React fiber); layout is checked visually,
  behaviour is unchanged code.

### Hydration checked in a production worker ✅

- **A real worker, not `next dev`:** `sites_prepare_next` built the app
  (Next 16.4.6 + OpenNext) but its Windows validation step failed
  ("Wrangler produced an unsupported Worker module"), so the built worker
  was run directly: `wrangler dev` on `.open-next/worker.js` with the local
  D1/R2 bindings, on port 3011.
- **Hydration works:** the login form carries real React fiber and props
  (`__reactFiber$…`), and typing the credentials then clicking Sign in
  (not `requestSubmit`) navigated to `/admin`.
- **The mobile menu works:** at 390 a real click on the menu button opens
  `#header-nav-menu` (Coeso, Board, My applications, Control room,
  Results, Sign out), a second click closes it, and Sign out in the panel
  returns to `/login`.
- **The placement form works:** on a temporary hired application, Record
  placement opens the form and a real click on Save placement wrote
  "Placed 3 Dec 2026 · $3,200 commission · still in the role".
- **The dev preview, not the app:** `next dev` on 3010 does not attach
  React on a fresh load and its HMR websocket fails with
  `ERR_INVALID_HTTP_RESPONSE`; that is why earlier reviews checked layout
  statically. No app change was needed.
- Temporary application, placement, admin, screenshot, seed scripts and
  temp config removed, both servers stopped; `tsc --noEmit` is clean.

### Deployed with pagination, stacked tables and a static OG card ✅

- **Every change since the reel stills is live** on production and preview:
  application ageing, placements and `/results`, offer pagination, the
  stacked applications table, the phone menu and the weekly digest.
- **Deploy blocker found and fixed:** the `/login` OG card was a `next/og`
  route. `next/og` pulls a font data module and two WASM modules into the
  Worker, and the Sites deployer rejects the data module ("Wrangler
  produced an unsupported Worker module"). The card is now a still
  `public/og-login.png` (1200×630, rendered from the route before it was
  removed) and the metadata points at it.
- **Deployed** to preview and production; both receipts succeeded and both
  environments report `published: true`. `GET /login` is 200 HTML and
  `/og-login.png` is 200 image/png on both origins, and production's
  `og:image` meta points at the static card.

### Paginated admin applications ✅

- **No silent cap:** `listApplications` no longer stops at `LIMIT 300`,
  so an older application cannot disappear from the control room or the
  CSV/backup reads.
- **The same pager as the offers table:** the applications table moved to
  `components/applications-table.tsx` (client), ten applications per page,
  shared `Pager` with Previous / Page X of Y / Next and "Showing 1–10 of
  N applications"; a hired application keeps its placement row on the
  page it starts on.
- **Checked in a production worker build** (the dev preview still does not
  hydrate): with 13 temporary applications, page 1 shows 10 rows plus the
  hired placement row and "Page 1 of 2"; Next shows the remaining three
  ("Showing 11–13 of 13"), Next disabled, Previous enabled. At 390 the
  stacked blocks and the pager sit inside the 380px page with no sideways
  scroll.
- **Also moved** the received/waiting formatters to
  `lib/application-format.ts` so the page and the table share them.
- Temporary applications, placement, admin, screenshots, seed scripts and
  the temporary Worker config removed; `tsc --noEmit` clean.


### Offers Board — the twelve follow-ups

- **Notifications without a secret:** the webhook is now saved in the database
  from `/admin` → Discord webhook (admin-only `GET/POST /api/settings/discord`).
  A saved value wins over `DISCORD_WEBHOOK_URL`, the token is never returned
  (only a masked host), and the test ping, live application and weekly digest
  all read the same config. Setting the secret is now optional, not a blocker.
- **Applications search, filters and bulk actions:** search across name,
  username, email, handle, offer and company; status chips with counts; an
  offer filter; a sort toggle. All of it is in the URL, so a filtered view is
  shareable. Selecting rows on a page exposes one-click bulk moves to
  Reviewing / Shortlisted / Hired.
- **Server-side pagination:** `listApplicationsPage()` filters, counts and
  pages in SQL (10 per page) with `q`/`status`/`offer`/`sort`/`page` params, so
  the admin table no longer loads every application or searches only the
  current page. Placement rows are fetched for the visible page only, and the
  member's own applications page pages in SQL too — the old `LIMIT 100` cap is
  gone.
- **Login throttling + session revocation:** `login_attempts` counts failures
  per IP and per username (5 in 15 minutes locks for 15 minutes, `429` with a
  `retry-after`), checked before the password is verified. Accounts gained
  `session_version`, carried in the session cookie; a password reset, disable
  or reset-admin bumps it, so every cookie signed with the old secret stops
  working immediately. Tokens issued before this change still work until
  their first reset.
- **Tested backup restore:** backups now include placements (v2). `POST
  /api/backup/restore` validates every row before writing and restores in
  `merge` or `replace`; accounts are deliberately skipped because the file has
  no hashes. A UI panel under Applications takes the downloaded file.
- **Audit log:** `audit_log` records offers, applications, placements,
  accounts, the webhook, restores and retention sweeps; `/admin/audit` pages
  them newest first. Writing an entry can never break the action it records.
- **Realistic preview seed:** `POST /api/admin/seed-demo` adds eight offers
  (one already past its closing day), twelve applications across every status
  and two placements. It refuses a board that already has applications and is
  idempotent via a `settings` marker.
- **Expired offers close themselves:** `closeExpiredOffers()` flips open offers
  whose closing day has passed to `closed` on each Control-room load, so the
  board, the status column and Needs attention agree without a cron.
- **Monitoring:** `GET /api/health` reports D1 latency and answers `503` when
  the database is down; route and root errors now render readable boundaries
  and log. `npm run smoke -- <origin>` checks six read-only things on a real
  deployment.
- **Applicant retention:** `GET/POST /api/admin/retention` previews and prunes
  non-hired applications older than `RETENTION_DAYS` (default 365), behind a
  Maintenance panel that shows the count first.
- **Checked:** `bun run typecheck` and `bun run build` clean. Against the local
  D1-backed dev server with a throwaway admin: 6th bad password `429`; seed
  returned 12 applications / 2 placements; `/admin` showed "Showing 1–10 of
  12" and page 2 "Showing 11–12"; `?q=Ravi` and `?status=hired` narrowed to
  the right rows; the expired seeded offer read `closed`; backup → delete one
  offer → merge restore brought it back (14 offers, 12 applications, 2
  placements); retention preview `0`; the webhook saved and read back masked;
  a password reset turned the old cookie's `/admin` into `307` while the new
  password signed in (`200`). `smoke-test.mjs` passed 6/6 locally. Temporary
  admin, rows, markers and scripts were removed and the local board is back to
  its six demo offers and no applications.
- **Not verified:** no browser interaction was run (the dev preview does not
  hydrate here), and nothing is deployed — production still runs the previous
  build, so the smoke test against it waits for the next deploy.
