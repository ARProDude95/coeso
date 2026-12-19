import { useEffect } from 'react'
import { Link } from '@tanstack/react-router'

import { ArrowIcon, Button, Card, Eyebrow, buttonClasses } from './ui'
import { DISCORD, SiteFooter, SiteHeader } from './layout'

/* Branded replacement for the router's default "not found" screen. Rendered
   by the root route, so unmatched URLs still get the real header and footer. */

const ELSEWHERE = [
  { label: 'Home', to: '/' },
  { label: 'Coeso Stage event', to: '/stage-event' },
  { label: 'Stage archive', to: '/archive' },
  { label: 'The Roster by Coeso', to: '/roster' },
  { label: 'Coeso Offers Board', to: '/offers-board' },
] as const

export function NotFound() {
  /* The root head carries the site title; a 404 should not keep it, and it
     should stay out of search results. */
  useEffect(() => {
    const previous = document.title
    document.title = 'Page not found — Coeso'
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    document.head.appendChild(robots)

    return () => {
      document.title = previous
      robots.remove()
    }
  }, [])

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-site px-6 pt-16 pb-24 sm:pt-24">
        <p
          aria-hidden="true"
          className="font-serif text-[5.5rem] leading-none font-semibold text-gold/40 sm:text-[8rem]"
        >
          404
        </p>
        <h1 className="mt-3 max-w-2xl font-serif text-3xl font-semibold text-balance sm:text-[2.8rem] sm:leading-[1.1]">
          This room doesn&apos;t exist.
        </h1>
        <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-pretty text-cream/90">
          The link is broken or the page has moved. Nothing is lost — the
          community is where it always is.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/" className={buttonClasses()}>
            Back to home
            <ArrowIcon />
          </Link>
          <Button href={DISCORD} external variant="ghost">
            Join the Discord free
          </Button>
        </div>

        <Card className="mt-14 p-7">
          <Eyebrow>Where to go instead</Eyebrow>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {ELSEWHERE.map((link) => (
              <li key={link.label}>
                <Link
                  to={link.to}
                  className="flex items-center justify-between gap-3 rounded-xl border border-cream/14 px-4 py-3 text-[15px] text-cream/85 transition hover:border-gold/40 hover:bg-cream/5 hover:text-cream"
                >
                  {link.label}
                  <ArrowIcon size={14} className="shrink-0 text-gold" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </main>

      <SiteFooter />
    </div>
  )
}
