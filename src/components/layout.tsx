import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'

import { ArrowIcon, Button, Card, Eyebrow } from './ui'
import { EVENTS, trackAttrs } from '../lib/analytics'

export const DISCORD = 'https://discord.gg/ubRM7uUUxs'

export const MEMBERSHIP_URL = 'https://whop.com/checkout/plan_CbS5XQPO7YCnV'

/** Live product: private job board for Coeso sales reps. */
export const OFFERS_BOARD =
  'https://coeso-offers-board-gzjzfv.freebuff.site/offers'

const NAV = [
  { label: 'Home', to: '/', hash: undefined },
  { label: 'About', to: '/', hash: 'about' },
  { label: 'Products', to: '/', hash: 'products' },
  { label: 'Stage', to: '/', hash: 'stage' },
  { label: 'Founder', to: '/', hash: 'founder' },
  { label: 'Join', to: '/', hash: 'join' },
  { label: 'Roster', to: '/roster', hash: undefined },
  { label: 'Offers Board', href: OFFERS_BOARD },
] as const

export function Logo({ className = 'h-9 w-auto' }: { className?: string }) {
  return (
    <img
      src="/logo.png"
      alt="Coeso"
      width={987}
      height={230}
      className={className}
    />
  )
}

/* Only sections that appear in the header nav can be highlighted. */
const SECTION_IDS = ['about', 'products', 'stage', 'founder', 'join']

export function SiteHeader({ active }: { active?: 'stage' }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [section, setSection] = useState('')
  const barRef = useRef<HTMLDivElement>(null)

  /* Reading progress, header state, and which home section is in view.
     One rAF-coalesced read per frame: the bar is written straight to the DOM so
     scrolling never re-renders the header, and nothing is skipped or delayed. */
  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const page = document.documentElement
      const max = page.scrollHeight - window.innerHeight
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (barRef.current) barRef.current.style.transform = `scaleX(${ratio})`
      setScrolled(window.scrollY > 8)

      const present = SECTION_IDS.filter((id) => document.getElementById(id))
      if (!present.length) {
        setSection('')
        return
      }

      let current = ''
      for (const id of present) {
        const element = document.getElementById(id)
        if (element && element.getBoundingClientRect().top <= 130) current = id
      }
      setSection(current)
    }

    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const tabClass = (label: string, hash?: string) => {
    const current =
      (active === 'stage' && label === 'Stage') ||
      (active !== 'stage' && !!hash && hash === section)
    /* No transition on these tabs: the highlight has to land on the frame the
       scroll crossed the threshold, and a hover-only fade would leave the
       tint easing in but snapping out. Both states now swap on one frame. */
    return `rounded-full px-3 py-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase ${
      current
        ? 'bg-gold text-forest'
        : 'text-muted hover:bg-cream/5 hover:text-cream'
    }`
  }

  return (
    <header
      /* No shadow on scroll: adding one forces a re-raster of the blurred
         header layer and showed up as a ~50ms hitch on the first wheel tick. */
      className={`sticky top-0 z-30 border-b border-cream/14 backdrop-blur-md transition-colors ${
        scrolled ? 'bg-forest/95' : 'bg-forest/80'
      }`}
    >
      <div className="mx-auto flex h-[70px] max-w-site items-center justify-between gap-4 px-6">
        <Link
          to="/"
          aria-label="Coeso home"
          onClick={() => setOpen(false)}
          className="shrink-0"
        >
          <Logo className="h-8 w-auto" />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 rounded-full border border-cream/14 bg-deep/60 p-1 xl:flex"
        >
          {NAV.map((item) =>
            'href' in item ? (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener"
                {...trackAttrs(EVENTS.offersBoard, 'header')}
                className={tabClass(item.label)}
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                hash={item.hash}
                className={tabClass(item.label, item.hash)}
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <Link
            to="/stage-event"
            className="whitespace-nowrap text-[11px] font-semibold tracking-[0.14em] text-muted uppercase transition hover:text-cream"
          >
            Stage event
          </Link>
          <Button
            href={DISCORD}
            external
            size="sm"
            data={trackAttrs(EVENTS.discordJoin, 'header')}
            className="whitespace-nowrap"
          >
            Join the Discord
          </Button>
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((value) => !value)}
          className="rounded-full border border-cream/24 px-4 py-2 text-sm text-cream transition hover:bg-cream/5 xl:hidden"
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px overflow-hidden bg-cream/10"
      >
        <div
          ref={barRef}
          className="h-full origin-left bg-gold/80 will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="border-t border-cream/14 px-6 pt-4 pb-6 xl:hidden"
        >
          <div className="flex flex-col items-start gap-1 text-[15px]">
            {NAV.map((item) =>
              'href' in item ? (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener"
                  onClick={() => setOpen(false)}
                  {...trackAttrs(EVENTS.offersBoard, 'mobile-menu')}
                  className={tabClass(item.label)}
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  hash={item.hash}
                  onClick={() => setOpen(false)}
                  className={tabClass(item.label, item.hash)}
                >
                  {item.label}
                </Link>
              ),
            )}
            <Link
              to="/stage-event"
              onClick={() => setOpen(false)}
              className={tabClass('Stage event')}
            >
              Stage event
            </Link>
            <Button
              href={MEMBERSHIP_URL}
              external
              size="sm"
              className="self-start"
            >
              Become a member — $29/month
            </Button>
            <a
              href={DISCORD}
              target="_blank"
              rel="noopener"
              {...trackAttrs(EVENTS.discordJoin, 'mobile-menu')}
              className="tap-target -my-0.5 text-sm text-muted underline underline-offset-2"
            >
              or join the Discord free
            </a>
          </div>
        </nav>
      )}
    </header>
  )
}

const FOOTER_LINKS = [
  { label: 'Home', to: '/', hash: undefined },
  { label: 'About', to: '/', hash: 'about' },
  { label: 'Products', to: '/', hash: 'products' },
  { label: 'Stage', to: '/', hash: 'stage' },
  { label: 'Founder', to: '/', hash: 'founder' },
  { label: 'Member wins', to: '/', hash: 'proof' },
  { label: 'Join', to: '/', hash: 'join' },
  { label: 'Stage Event', to: '/stage-event', hash: undefined },
  { label: 'Archive', to: '/archive', hash: undefined },
  { label: 'Roster', to: '/roster', hash: undefined },
  { label: 'Offers Board', href: OFFERS_BOARD },
] as const

export function SiteFooter() {
  return (
    <footer className="border-t border-gold/30">
      <div className="mx-auto grid max-w-site gap-8 px-6 py-12 md:grid-cols-[1.4fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-faint">
            Where agency people make moves — a Discord-based agency community of
            3,000+ members, with sales, advertising, and partnerships inside.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted md:justify-end"
        >
          {FOOTER_LINKS.map((link) =>
            'href' in link ? (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener"
                {...trackAttrs(EVENTS.offersBoard, 'footer')}
                className="tap-target -my-0.5 transition hover:text-cream"
              >
                {link.label}
              </a>
            ) : (
              <Link
                key={link.label}
                to={link.to}
                hash={link.hash}
                className="tap-target -my-0.5 transition hover:text-cream"
              >
                {link.label}
              </Link>
            ),
          )}
          <a
            href={DISCORD}
            target="_blank"
            rel="noopener"
            {...trackAttrs(EVENTS.discordJoin, 'footer')}
            className="tap-target -my-0.5 transition hover:text-cream"
          >
            Discord
          </a>
        </nav>
      </div>
      <div className="mx-auto max-w-site px-6 pb-10 text-sm text-faint">
        © {new Date().getFullYear()} Coeso. All rights reserved.
      </div>
    </footer>
  )
}

export function Breadcrumbs({
  items,
}: {
  items: { label: string; to?: string; hash?: string }[]
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-2 text-sm text-muted"
    >
      {items.map((item, index) => (
        <span key={item.label} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden="true">/</span>}
          {item.to ? (
            <Link
              to={item.to}
              hash={item.hash}
              className="tap-target -my-0.5 transition hover:text-cream"
            >
              {item.label}
            </Link>
          ) : (
            <span>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

export function PageHead({
  crumbs,
  label,
  title,
  lede,
  children,
}: {
  crumbs: { label: string; to?: string; hash?: string }[]
  label: ReactNode
  title: string
  lede: string
  children?: ReactNode
}) {
  return (
    <div className="mx-auto max-w-site px-6 pt-14 pb-12">
      <Breadcrumbs items={crumbs} />
      <div className="mt-7">{label}</div>
      <h1 className="mt-4 max-w-3xl font-serif text-[2.4rem] leading-[1.05] font-semibold tracking-[-0.01em] text-balance sm:text-[3.2rem]">
        {title}
      </h1>
      <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-pretty text-cream/90">
        {lede}
      </p>
      {children}
    </div>
  )
}

export function Panel({
  id,
  title,
  sub,
  children,
}: {
  id?: string
  title: string
  sub?: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className="rounded-card border border-cream/14 bg-deep p-7 sm:p-8"
    >
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      {sub && <p className="mt-2 text-sm text-cream/90">{sub}</p>}
      <div className="mt-6">{children}</div>
    </section>
  )
}

export function CtaBand({
  id,
  eyebrow,
  title,
  body,
  note,
  secondary,
  cta = {
    href: DISCORD,
    label: 'Join the Discord',
    data: trackAttrs(EVENTS.discordJoin, 'cta-band'),
  },
}: {
  id?: string
  eyebrow?: string
  title: string
  body: string
  note?: string
  secondary?: ReactNode
  cta?: { href: string; label: string; data?: Record<string, string> }
}) {
  return (
    <section id={id} className="mx-auto max-w-site px-6 pb-24">
      <Card
        tone="moss"
        accent="gold"
        className="bg-gradient-to-br from-moss via-moss to-deep px-8 py-14 text-center sm:px-14"
      >
        {eyebrow && <Eyebrow tone="cream">{eyebrow}</Eyebrow>}
        <h2
          className={`mx-auto max-w-2xl font-serif text-3xl font-semibold text-balance ${
            eyebrow ? 'mt-4' : ''
          }`}
        >
          {title}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-[17px] leading-relaxed text-cream">
          {body}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Button href={cta.href} external data={cta.data}>
            {cta.label}
            <ArrowIcon />
          </Button>
          {secondary && (
            <span className="text-sm text-cream">{secondary}</span>
          )}
        </div>
        {note && <div className="mt-4 text-sm text-cream">{note}</div>}
      </Card>
    </section>
  )
}
