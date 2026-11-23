import { useEffect } from 'react'
import {
  HeadContent,
  Scripts,
  createRootRoute,
  useLocation,
} from '@tanstack/react-router'

import { NotFound } from '../components/not-found'
import appCss from '../styles.css?url'
import { UMAMI_SCRIPT, UMAMI_WEBSITE_ID } from '../lib/analytics'
import { absoluteUrl } from '../lib/seo'
import {
  ldJson,
  organizationSchema,
  siteOrigin,
} from '../lib/structured-data'

export const Route = createRootRoute({
  /* Fallback metadata only — each page supplies its own canonical and
     og:url through `pageHead`. Nothing here pins a host. */
  head: async () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Coeso — Discord for agencies' },
      {
        name: 'description',
        content:
          'Coeso connects agency owners, freelancers, and businesses through Discord — 3,000+ members closing deals, running promotions, and building partnerships. Free to join; membership is $29/month.',
      },
      { property: 'og:title', content: 'Coeso — Discord agency community' },
      {
        property: 'og:description',
        content:
          '3,000+ agency owners, freelancers, and businesses. Sales, advertising, partnerships — and the Coeso Stage.',
      },
      { property: 'og:image', content: await absoluteUrl('/og.png') },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:site_name', content: 'Coeso' },
      /* The brand, once, for every route. */
      ldJson(organizationSchema(await siteOrigin())),
    ],
    links: [
      /* Fraunces and Inter are self-hosted from /public/fonts and declared in
         styles.css — no third-party font origin on the critical path. The
         preloads start both downloads with the HTML rather than after the
         stylesheet is parsed, so the swap lands before first paint instead of
         reflowing the hero underneath it. `crossorigin` is required for font
         preloads even same-origin, and must match the @font-face fetch mode. */
      {
        rel: 'preload',
        href: '/fonts/fraunces-latin.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'preload',
        href: '/fonts/inter-latin.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' },
    ],
  }),
  notFoundComponent: NotFound,
  shellComponent: RootDocument,
})

/* The app's name, which Whop stamps into the root document title. */
/* Must equal the app's name on Whop: that is the <title> Whop's hosting writes
   into the root document, and the value its reassert script keeps restoring. */
const APP_NAME = 'Coeso — Discord for agencies'

/* Whop serves the app's name as the document title for the root request and
   re-asserts it from a `head` observer whenever it differs, so the home tab
   reads "Coeso" instead of the tagline. Once hydrated, put the route's own
   title back — from the og:title `pageHead` already emits, so the title has a
   single source of truth — and ignore later writes of just the app name, which
   is what keeps the observer from winning the race. */
function TitleResync() {
  const { pathname } = useLocation()

  /* Every page titles itself; only the app name is never a real title, so
     swallow just that write for the life of the page and let every route keep
     its own. */
  useEffect(() => {
    const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'title')
    if (!descriptor?.get || !descriptor.set) return

    const { get, set } = descriptor
    Object.defineProperty(document, 'title', {
      configurable: true,
      get: () => get.call(document),
      set: (value: string) => {
        if (value === APP_NAME) return
        set.call(document, value)
      },
    })

    return () => {
      Reflect.deleteProperty(document, 'title')
    }
  }, [])

  /* The root request ships the app name, so restore the home title once. */
  useEffect(() => {
    if (pathname !== '/') return
    const title = document
      .querySelector('meta[property="og:title"]')
      ?.getAttribute('content')
    if (title && document.title !== title) document.title = title
  }, [pathname])

  return null
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {UMAMI_WEBSITE_ID ? (
          <script defer src={UMAMI_SCRIPT} data-website-id={UMAMI_WEBSITE_ID} />
        ) : null}
      </head>
      <body>
        <div className="site-ambient" aria-hidden="true" />
        <TitleResync />
        {children}
        <Scripts />
      </body>
    </html>
  )
}
