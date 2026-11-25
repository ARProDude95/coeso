/* Lightweight, cookieless analytics (Umami Cloud).
   The site stays silent until UMAMI_WEBSITE_ID is set. */

export const UMAMI_SCRIPT = 'https://cloud.umami.is/script.js'

/** Website ID from Umami Cloud (Settings -> Websites). Public by design, but
   kept out of the repo: the value comes from the build environment, so set
   `VITE_UMAMI_WEBSITE_ID` in `.env` (gitignored) before building or deploying.
   Empty means the site stays silent — no script tag, no clicks recorded. */
export const UMAMI_WEBSITE_ID = (
  import.meta.env.VITE_UMAMI_WEBSITE_ID ?? ''
).trim()

/** Event names live here so the reports stay consistent. */
export const EVENTS = {
  discordJoin: 'discord-join-click',
  membership: 'membership-checkout-click',
  offersBoard: 'offers-board-click',
  demo: 'roster-demo-request',
  archive: 'stage-archive-click',
} as const

/** Umami records an event on click and stores `section` as event data. */
export function trackAttrs(
  event: string,
  section: string,
): Record<string, string> {
  return {
    'data-umami-event': event,
    'data-umami-event-section': section,
  }
}
