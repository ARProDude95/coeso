/* JSON-LD for the pages, built from the same constants the copy uses: the
   event object, the FAQ array, and the site's own meta description. Nothing
   here invents a date, a price or an answer that the page does not state.

   TanStack Router renders `{ 'script:ld+json': ... }` inside a route's head
   meta as a <script type="application/ld+json"> in the document head. */

import type { JSX } from 'react'

import { MEMBERSHIP_URL } from '#/components/layout'
import { EVENT } from '#/lib/event'
import { absoluteUrl } from '#/lib/seo'
import type { FaqEntry } from '#/lib/faq'

/** Origin of the request being rendered — coeso.biz in production. */
export async function siteOrigin() {
  return new URL(await absoluteUrl('/')).origin
}

/**
 * A head-meta entry carrying JSON-LD. The router lifts `script:ld+json` out of
 * the meta array and renders it as <script type="application/ld+json">, but its
 * head type only models real <meta> attributes — hence the cast here, once,
 * instead of at each call site.
 */
export function ldJson(schema: object): JSX.IntrinsicElements['meta'] {
  return { 'script:ld+json': schema } as unknown as JSX.IntrinsicElements['meta']
}

/** The brand, emitted once from the root head so every page carries it. */
export function organizationSchema(origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Coeso',
    url: origin,
    logo: `${origin}/logo.png`,
    description:
      'Coeso connects agency owners, freelancers, and businesses through Discord — 3,000+ members closing deals, running promotions, and building partnerships. Free to join; membership is $29/month.',
  }
}

/** One Question per visible FAQ row, in the order they are rendered. */
export function faqPageSchema(items: FaqEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}

/**
 * The Stage event. `dateISO` is null until the date is locked, and the page
 * reads "Monday · date TBC" until then, so the calendar fields are only
 * emitted once there is a real date — this node fills itself in from
 * src/lib/event.ts when the date and time are set.
 */
export function eventSchema(origin: string) {
  const dates = EVENT.dateISO
    ? {
        startDate: `${EVENT.dateISO}T${EVENT.startsAt}:00`,
        endDate: `${EVENT.dateISO}T${EVENT.endsAt}:00`,
      }
    : {}

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: EVENT.title,
    description:
      'Live inside the Discord — deeper talks, a structured agenda, and Q&A reserved for ticket holders. Built for agency owners, freelancers, and the businesses that work with them.',
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    url: `${origin}/stage-event`,
    location: {
      '@type': 'VirtualLocation',
      url: `${origin}/stage-event`,
    },
    organizer: {
      '@type': 'Organization',
      name: 'Coeso',
      url: origin,
    },
    offers: {
      '@type': 'Offer',
      name: 'Coeso membership — includes the Stage Event',
      description:
        'Membership is $29/month and includes the Stage Event — billed monthly, cancel anytime.',
      price: 29,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: MEMBERSHIP_URL,
    },
    ...dates,
  }
}
