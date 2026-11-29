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
  PageHead,
  SiteFooter,
  SiteHeader,
} from '#/components/layout'
import { EVENTS, trackAttrs } from '#/lib/analytics'
import { pageHead } from '#/lib/seo'
import shotData from '#/lib/roster-shots.json'

export const Route = createFileRoute('/roster')({
  head: () =>
    pageHead({
      path: '/roster',
      title:
        'Roster by Coeso — Rep roster, client offers, and placements for agencies',
      description:
        'Roster is the workspace Coeso runs on: a multi-tenant app to keep a bench of sales reps, post client offers, place the right rep, and pay out commissions.',
    }),
  component: Roster,
})

/* Every width here comes from src/lib/roster-shots.json, which `npm run shots`
   regenerates from the captures in roster-src/. A shot exists at 480w, 768w and
   its capture width, so the browser can pick the lightest file that still
   covers its viewport and pixel density. Below `lg` the shots are shown at their
   capture width inside a sideways scroller instead of shrinking, so the app's
   own text stays readable. */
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
  name: 'roster-list',
  alt: 'Roster workspace showing rep cards with status, vertical and placement, beside filters for status, experience, skill, language and availability',
  caption:
    'The bench: who is on it, who is placed, and what they are good at — filterable, not a spreadsheet.',
  label: 'Roster · bench',
}

const TOUR: TourShot[] = [
  {
    step: '01',
    kicker: 'Offers',
    name: 'offers',
    label: 'Roster · offers',
    title: 'Client offers, and the bench ranked against them.',
    body: 'Post an offer, set how many seats it needs, and tag what it requires. Every card carries the client, the vertical, the seats filled so far, and the rep already placed — so an open role never lives in a message thread.',
    points: [
      'Open, filled and closed status on every offer',
      'Needs tags — closing, CRM, paid social — plus seniority',
      'Suggested reps ranks the bench 0–100, with the factors behind the score',
    ],
    alt: 'Roster offers page with filters for vertical and status, and offer cards showing seats filled, needs tags, seniority and the rep placed',
    caption: 'Two offers: seats filled, what they need, and who is on them.',
  },
  {
    step: '02',
    kicker: 'Placements',
    name: 'pipeline',
    label: 'Roster · board',
    title: 'A board, so every placement has a stage.',
    body: 'Placements move through the board instead of getting lost in a doc. Drag a card or use its move menu, and the offer, the rep and the report all stay in step across the workspace.',
    points: [
      'Stages out of the box: Sourcing, Interviewing, Onboarding, Live',
      'Drag a card, or move it from the card menu',
      'Manage stages per workspace when your process differs',
    ],
    alt: 'Roster pipeline board with placements in Sourcing, Interviewing, Onboarding and Live columns, each card showing client, seats filled and stage',
    caption: 'Every offer in its stage, from sourcing through live.',
  },
  {
    step: '03',
    kicker: 'Reporting',
    name: 'reports',
    label: 'Roster · reports',
    title: 'Reports that show the gaps, not just the totals.',
    body: 'The number owners actually ask for — placement rate — sits next to reps placed, average bench time, and the per-vertical split that tells you where the bench is stacked and where it is empty.',
    points: [
      'Placement rate, reps placed, average bench time, bench samples',
      'Placements per offer, and reps versus placed by vertical',
      'A weekly digest of new members, top contributors and open pipeline',
    ],
    alt: 'Roster reports page showing 33% placement rate, 1/3 reps placed, 8.5 day average bench time and a per-vertical breakdown',
    caption:
      'The demo workspace: 33% placement rate and 8.5 days of average bench time.',
  },
]

const WORKSPACE = [
  {
    step: '04',
    title: 'Performance, earnings, and payouts',
    body: 'Log activity per placement, watch earnings accrue in a ledger, approve entries, then pay out one rep per batch with a CSV export. Commission rules are set per workspace.',
  },
  {
    step: '05',
    title: 'Pods and intros',
    body: 'Generate small pods grouped by industry that meet weekly with check-ins and streaks, and match members on what they offer against what they are looking for.',
  },
  {
    step: '06',
    title: 'Roles and access',
    body: 'Owner, admin, manager, and rep roles, with Discord login and role sync alongside email and password — so the people running the bench are not the only ones who can see it.',
  },
]

const HERO_FACTS = [
  'Free plan, no card needed to start',
  'CSV exports for the bench and payouts',
]

/* The 480w and 768w variants cover phones and tablets; the capture file is the
   last candidate, so wide screens still get full resolution. */
function srcSet(shot: Shot) {
  const { width, variants } = shotData[shot.name]
  return [
    ...variants.map((size) => `/roster/${shot.name}-${size}w.webp ${size}w`),
    `/roster/${shot.name}.webp ${width}w`,
  ].join(', ')
}

/* The product keeps its own dark theme, so each screenshot sits in a window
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
              src={`/roster/${shot.name}.webp`}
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

function Roster() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <PageHead
          crumbs={[{ label: 'Home', to: '/' }, { label: 'Roster' }]}
          label={<Badge dot>Beta · Roster by Coeso</Badge>}
          title="Run your rep roster like a pipeline."
          lede="Roster is the workspace Coeso runs on: a multi-tenant app for agencies and communities to keep a bench of sales reps, post client offers, place the right rep, and pay out commissions — without a spreadsheet in sight."
        >
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              href={DISCORD}
              external
              data={trackAttrs(EVENTS.demo, 'roster-hero')}
            >
              Request a demo
              <ArrowIcon />
            </Button>
            <a
              href="#tour"
              className="tap-target text-[15px] text-gold underline underline-offset-2"
            >
              See the workspace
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
              eyebrow="A tour of the workspace"
              title="Four screens run the whole bench."
              lede="Captured from a demo workspace: the bench, the offers, the board those offers move across, and the reports that come out of it."
            />
            <div>
              {TOUR.map((shot, index) => (
                <TourRow key={shot.name} shot={shot} index={index} />
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-cream/14 bg-gradient-to-b from-moss/25 to-deep">
          <div className="mx-auto max-w-site px-6 py-20">
            <SectionHead
              eyebrow="Also in the workspace"
              title="The work that happens after the placement."
              lede="Reporting on a rep's month, paying them out, and keeping a community's members moving — inside the same install."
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
              Built to be sold to other communities.
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-cream/90">
              Every decision in the schema and the code assumes many isolated
              tenants. Coeso is workspace number one; the same install runs
              another agency&apos;s roster without leaking a single record.
            </p>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-cream/90">
              Billing runs on Stripe or Razorpay, configured per workspace.
            </p>
          </div>
        </Section>

        <CtaBand
          eyebrow="Roster beta"
          title="Want a workspace for your own bench?"
          body="Roster is in beta. Tell us how many reps you run and how you place them, and we will set up a workspace and walk you through it."
          note="Requests go through the Coeso Discord — same place as everything else."
          cta={{
            href: DISCORD,
            label: 'Request a demo or join the beta',
            data: trackAttrs(EVENTS.demo, 'roster-cta'),
          }}
        />
      </main>

      <SiteFooter />
    </div>
  )
}
