import type { CSSProperties } from 'react'
import { createFileRoute } from '@tanstack/react-router'

import {
  ArrowIcon,
  Badge,
  Button,
  Card,
  CheckIcon,
  Eyebrow,
  Section,
  SectionHead,
} from '#/components/ui'
import {
  CtaBand,
  DISCORD,
  OFFERS_BOARD,
  PageHead,
  SiteFooter,
  SiteHeader,
} from '#/components/layout'
import { EVENTS, trackAttrs } from '#/lib/analytics'
import { pageHead } from '#/lib/seo'
import shotData from '#/lib/offers-shots.json'

export const Route = createFileRoute('/offers-board')({
  head: () =>
    pageHead({
      path: '/offers-board',
      title:
        'Coeso Offers Board — private setter and closer roles for Coeso members',
      description:
        'The Coeso Offers Board is an invite-only job board for Coeso members: real setter and closer roles with the commission on the card, side-by-side comparison, one-minute applications, and a control room for the Owner.',
    }),
  component: OffersBoard,
})

/* Every width here comes from src/lib/offers-shots.json, which
   `npm run shots:offers` regenerates from the captures in offers-src/. A shot
   exists at 480w, 768w and its capture width, so the browser can pick the
   lightest file that still covers its viewport and pixel density. Below `lg`
   the shots are shown at their capture width inside a sideways scroller
   instead of shrinking, so the app's own text stays readable. */
type ShotName = keyof typeof shotData

type Shot = {
  name: ShotName
  alt: string
  caption: string
  label: string
}

type TourShot = Shot & {
  step: string
  kicker: string
  title: string
  body: string
  points: string[]
}

const HERO_SHOT: Shot = {
  name: 'board',
  alt: 'Offers Board home page headed "Offers worth closing." with open offer, new this week and application counters, search and filter chips, and offer cards showing company, role and commission',
  caption:
    'The board: seven open roles, the commission on every card, and search and filters above the grid.',
  label: 'Offers Board · the board',
}

const TOUR: TourShot[] = [
  {
    step: '01',
    kicker: 'Members only',
    name: 'members-only',
    label: 'Offers Board · sign in',
    title: 'A private board, behind a login.',
    body: 'The Offers Board is invite only. There is no sign-up form anywhere: every account is created by Coeso’s Owner and handed out with a one-time password. Signed out, the board is a blurred teaser behind the door; signed in, every read and every write is checked against your session.',
    points: [
      'No sign-up — message a1rymn on Discord to get an account',
      'Members read and apply; only the Owner can post or edit offers',
      'Repeated wrong passwords lock sign-in for a few minutes',
    ],
    alt: 'Offers Board sign-in page headed "Members only." with Discord contact cards, a username and password form, and a blurred teaser of the board behind the door',
    caption: 'The gate: invite only, with the board blurred behind it.',
  },
  {
    step: '02',
    kicker: 'The offer',
    name: 'offer',
    label: 'Offers Board · role',
    title: 'The whole offer, before you give a call away.',
    body: 'Each card leads with the commission — 18% of contract value, $120 per held call — then opens into a full role page: pay structure, what the business sells, what they need, and the closing date. The apply form sits on the same screen, so a member can go from reading to applying without a CV or a cover letter.',
    points: [
      'Commission and pay structure are the headline figures, not a footnote',
      'Description, requirements, posted date and closing date together',
      'Apply with email, Discord, experience and hours — no CV, no cover letter',
    ],
    alt: 'Offer detail page for a high-ticket closer role at Northwind Growth, showing commission, pay structure, closing date, requirements and an apply form in the right-hand panel',
    caption:
      'A closer role at Northwind Growth: 18% of contract value, with the apply form on the right.',
  },
  {
    step: '03',
    kicker: 'Search and compare',
    name: 'compare',
    label: 'Offers Board · compare',
    title: 'Shortlist, compare, and pick the right room.',
    body: 'Search across titles, companies, requirements and pay structures, filter by role and pay type, and sort by newest, biggest commission, oldest or company A–Z. Star the offers worth a second look and hold up to three side by side. Shortlist and comparison both survive a reload.',
    points: [
      'Search, role chips and pay structure chips filter the whole board at once',
      'Compare up to three offers on role, commission, pay structure and posted date',
      'Shortlist and compare are saved in the browser, not lost on the next visit',
    ],
    alt: 'Offers Board with a comparison table open above the offer cards, comparing a high-ticket closer role and a full-cycle sales role on role, commission, pay structure and posted date, with a compare tray fixed at the bottom',
    caption:
      'Two offers side by side: role, commission, pay structure and posted date.',
  },
  {
    step: '04',
    kicker: 'Results',
    name: 'results',
    label: 'Offers Board · results',
    title: 'Hired, not just listed.',
    body: 'The Results page is proof the board places, never who: every placement shows the offer, company, start date, commission, contract value and whether the member is still in the role. The member placed is never named, and the query never reads a name.',
    points: [
      'Placements, combined commission, contract value and still-in-role counts',
      'One row per placement, from the offer and start date to the money',
      'Member identity is never read on the page, so it cannot leak',
    ],
    alt: 'Results page headed "Hired, not just listed." showing two placements, $4,700 combined commission, $37,800 contract value, 1/2 still in role, and a table of placements',
    caption:
      'Two placements recorded: $4,700 in commission on $37,800 of contract value.',
  },
  {
    step: '05',
    kicker: 'Control room',
    name: 'control-room',
    label: 'Offers Board · control room',
    title: 'The owner’s control room.',
    body: 'Coeso’s Owner runs everything from one admin view: post and edit offers, create members and reset passwords, move applications from received to hired, and record the placement that feeds Results. Needs-attention flags stale offers and applications still waiting on a reply.',
    points: [
      'Applications table with search, filters, status menu, bulk actions and CSV export',
      'Accounts manager with one-time passwords and instant disable',
      'Placement ledger, daily backups, audit log, retention purge and Discord alerts',
    ],
    alt: 'Control room admin page with open offers, total offers, members and applications counters, a needs-attention list of stale offers and applications waiting on a reply, and a post-an-offer form below',
    caption:
      'The control room: seven open offers and twelve applications, with anything waiting on a reply called out.',
  },
]

const WORKSPACE = [
  {
    step: '06',
    title: 'Your profile',
    body: 'A member profile with headline, bio, experience, skills, Loom and website, plus a strength meter. It is what Coeso’s Owner sees beside your application — and only you and the Owner can read it.',
  },
  {
    step: '07',
    title: 'My applications',
    body: 'Every application you send is tracked from Received to In review, Shortlisted and Hired, with the offer and the date beside it. One application per member per offer, and one page to watch it move.',
  },
  {
    step: '08',
    title: 'Alerts, backups and audit',
    body: 'Each new application pings the Owner’s Discord webhook with the member, the offer and the answers. Daily snapshots, a one-click backup download, a merge-or-replace restore and an audit log sit one click away.',
  },
]

const HERO_FACTS = [
  'Invite only — accounts come from Coeso',
  'Desktop and phone — the same board',
]

/* The 480w and 768w variants cover phones and tablets; the capture file is the
   last candidate, so wide screens still get full resolution. */
function srcSet(shot: Shot) {
  const { width, variants } = shotData[shot.name]
  return [
    ...variants.map((size) => `/offers-board/${shot.name}-${size}w.webp ${size}w`),
    `/offers-board/${shot.name}.webp ${width}w`,
  ].join(', ')
}

/* The product keeps its own slate theme, so each screenshot sits in a window
   frame instead of floating bare on the page ground. Below `lg` the shot keeps
   its native width inside a sideways scroller, so the app's own text stays
   readable instead of shrinking into a phone column. */
function ShotFigure({
  shot,
  priority = false,
  className = '',
}: {
  shot: Shot
  priority?: boolean
  className?: string
}) {
  const { width, height } = shotData[shot.name]

  return (
    <figure className={`shot-stage ${className}`}>
      <div className="overflow-hidden rounded-card border border-cream/14 bg-deep">
        <div className="border-b border-cream/14 bg-moss px-4 py-2.5 text-[11px] font-semibold tracking-[0.12em] text-cream uppercase">
          {shot.label}
        </div>
        <div
          role="region"
          tabIndex={0}
          aria-label={`${shot.label} screenshot — scroll sideways to see the whole screen`}
          className="shot-scroll"
        >
          <picture
            className="block"
            style={{ '--shot-width': `${width}px` } as CSSProperties}
          >
            <img
              src={`/offers-board/${shot.name}.webp`}
              srcSet={srcSet(shot)}
              sizes={`(min-width: 1024px) 1092px, ${width}px`}
              alt={shot.alt}
              width={width}
              height={height}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              className="block w-full"
            />
          </picture>
        </div>
      </div>
      <p className="mt-2 text-xs text-faint lg:hidden">
        Full size — scroll inside the frame.
      </p>
      <figcaption className="mt-3 text-sm text-muted">{shot.caption}</figcaption>
    </figure>
  )
}

function TourRow({ shot, index }: { shot: TourShot; index: number }) {
  const flipped = index % 2 === 1
  return (
    <article className="mt-16 first:mt-0">
      <div
        className={`grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 ${
          flipped ? 'lg:[&>*:first-child]:order-2' : ''
        }`}
      >
        <div>
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-full border border-gold/40 font-serif text-sm font-semibold text-gold">
              {shot.step}
            </span>
            <Eyebrow>{shot.kicker}</Eyebrow>
          </div>
          <h2 className="mt-4 max-w-xl font-serif text-2xl leading-[1.15] font-semibold text-balance sm:text-[2.1rem]">
            {shot.title}
          </h2>
          <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-cream/90">
            {shot.body}
          </p>
        </div>

        <ul className="space-y-3 text-[15px] leading-relaxed text-cream/90 lg:mt-2">
          {shot.points.map((point) => (
            <li key={point} className="flex gap-3">
              <CheckIcon />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <ShotFigure shot={shot} className="mt-8" />
    </article>
  )
}

function OffersBoard() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <PageHead
          crumbs={[{ label: 'Home', to: '/' }, { label: 'Offers Board' }]}
          label={<Badge dot>Live · Coeso Offers Board</Badge>}
          title="Every open role, with the split on the card."
          lede="The Offers Board is Coeso’s private job board: a login-gated list of setter, closer and full-cycle roles from businesses inside the community. Members read the offer, see the commission, compare roles side by side, and apply in under a minute — and the Owner tracks every application from one control room."
        >
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              href={OFFERS_BOARD}
              external
              data={trackAttrs(EVENTS.offersBoard, 'offers-board-hero')}
            >
              Open the Offers Board
              <ArrowIcon />
            </Button>
            <a
              href="#tour"
              className="tap-target text-[15px] text-gold underline underline-offset-2"
            >
              See the board
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-faint">
            {HERO_FACTS.map((fact) => (
              <li key={fact} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-1 rounded-full bg-gold/70" />
                {fact}
              </li>
            ))}
          </ul>
        </PageHead>

        <div className="mx-auto max-w-site px-6 pb-20">
          <ShotFigure shot={HERO_SHOT} priority />
        </div>

        <section
          id="tour"
          className="border-y border-cream/14 bg-gradient-to-b from-moss/25 to-deep"
        >
          <div className="mx-auto max-w-site px-6 py-20">
            <SectionHead
              eyebrow="A tour of the board"
              title="Five screens, from the door to the deal."
              lede="Captured from the Offers Board demo data: the sign-in gate, an offer and its apply form, the comparison view, the results it produces, and the control room behind it all."
            />
            <div className="mt-16">
              {TOUR.map((shot, index) => (
                <TourRow key={shot.name} shot={shot} index={index} />
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-cream/14 bg-gradient-to-b from-moss/25 to-deep">
          <div className="mx-auto max-w-site px-6 py-20">
            <SectionHead
              eyebrow="Also on the board"
              title="The parts that happen around the offer."
              lede="A profile that speaks for the member, a timeline for every application, and the alerts and backups that keep the Owner in step."
            />
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {WORKSPACE.map((item, index) => (
                <Card
                  key={item.title}
                  accent={(['gold', 'teal', 'moss'] as const)[index % 3]}
                  className="flex flex-col p-7"
                >
                  <span className="font-serif text-sm font-semibold text-gold">
                    {item.step}
                  </span>
                  <h3 className="mt-3 font-serif text-xl font-semibold">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-cream/90">
                    {item.body}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <Section className="py-20">
          <div className="rounded-card border border-cream/14 border-l-2 border-l-gold/50 bg-deep p-8 sm:p-10">
            <h2 className="font-serif text-2xl font-semibold">
              Private by default, not by promise.
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-cream/90">
              Nothing on the board is public. Every read needs a session, every
              write needs an Owner account, and disabling or deleting an account
              ends access on the next request.
            </p>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-cream/90">
              Passwords are stored as PBKDF2-SHA256 hashes and sessions are
              HMAC-signed httpOnly cookies. The board runs on Cloudflare Workers
              with D1.
            </p>
          </div>
        </Section>

        <CtaBand
          eyebrow="Coeso Offers Board"
          title="Want in on the board?"
          body="Access is invite only — message a1rymn on Discord for an account, or to have your offer posted. Members read the offers and apply in under a minute."
          note="Every account and every offer is created by Coeso’s Owner."
          secondary={
            <a
              href={DISCORD}
              target="_blank"
              rel="noopener"
              {...trackAttrs(EVENTS.discordJoin, 'offers-board-cta')}
              className="tap-target underline underline-offset-2 hover:text-cream"
            >
              or ask for access in Discord
            </a>
          }
          cta={{
            href: OFFERS_BOARD,
            label: 'Open the Offers Board',
            data: trackAttrs(EVENTS.offersBoard, 'offers-board-cta'),
          }}
        />
      </main>

      <SiteFooter />
    </div>
  )
}
