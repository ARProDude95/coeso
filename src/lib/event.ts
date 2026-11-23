/* Single source of truth for the Coeso Stage event.
   Change the date, times or lineup status here and every page, badge and
   CTA label follows — no route hard-codes when the event happens. */

export const EVENT = {
  title: 'The first paid Coeso Stage Event',
  /**
   * Confirmed date as `YYYY-MM-DD`. Leave `null` until the date is locked:
   * every page then reads "Monday · date TBC" instead of guessing a date.
   */
  dateISO: '2026-11-23' as string | null,
  startsAt: '18:00',
  endsAt: '20:30',
  /** 'pending' until the lineup is announced, then 'confirmed'. */
  lineup: 'pending' as 'pending' | 'confirmed',
  venue: 'Live in the Coeso Discord',
}

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** "Monday 23 November", or "Monday · date TBC" before the date is set. */
export const EVENT_DATE_LABEL = EVENT.dateISO
  ? DATE_FORMAT.format(new Date(`${EVENT.dateISO}T12:00:00`))
  : 'Monday · date TBC'

/** "18:00–20:30" */
export const EVENT_TIME_LABEL = `${EVENT.startsAt}–${EVENT.endsAt}`

/** 'Upcoming' until the event date passes, then 'Wrapped'. */
export const EVENT_STATUS =
  EVENT.dateISO && new Date(`${EVENT.dateISO}T23:59:59`) < new Date()
    ? 'Wrapped'
    : 'Upcoming'

export const EVENT_LINEUP_LABEL =
  EVENT.lineup === 'pending' ? 'Lineup pending' : 'Lineup confirmed'
