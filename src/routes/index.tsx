import { useRef } from 'react'
import type { MouseEvent } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'

import {
  ArrowIcon,
  Badge,
  Button,
  Card,
  CheckIcon,
  Eyebrow,
  InfoIcon,
  Marquee,
  Section,
  SectionHead,
  SparkIcon,
  buttonClasses,
} from '#/components/ui'
import {
  CtaBand,
  DISCORD,
  MEMBERSHIP_URL,
  OFFERS_BOARD,
  SiteFooter,
  SiteHeader,
} from '#/components/layout'
import { EVENTS, trackAttrs } from '#/lib/analytics'
import { EVENT, EVENT_DATE_LABEL, eventHasPassed } from '#/lib/event'
import { pageHead } from '#/lib/seo'
import { faqEntries } from '#/lib/faq'
import {
  eventSchema,
  faqPageSchema,
  ldJson,
  siteOrigin,
} from '#/lib/structured-data'
import { DiscordPanel } from '#/components/discord-panel'
import { Reveal } from '#/components/reveal'

export const Route = createFileRoute('/')({
  head: async () => {
    const page = await pageHead({
      path: '/',
      title: 'Coeso — Discord for agencies',
      description:
        'Coeso connects agency owners, freelancers, and businesses through Discord — 4,000+ members closing deals, running promotions, and building partnerships. Free to join; membership is $29/month.',
    })

    /* Structured data for what this page shows: the Stage event it advertises
       and the FAQ it renders below. Built from the same copy, so the two
       cannot drift apart. */
    const origin = await siteOrigin()

    return {
      ...page,
      meta: [
        ...page.meta,
        ldJson(eventSchema(origin)),
        ldJson(faqPageSchema(faqEntries())),
      ],
    }
  },
  component: Home,
})

const ENGINES = [
  {
    title: 'Sales',
    body: 'Helping members close deals and grow client pipelines — with live deal talk, pricing references, and warm intros from people who sell every day.',
  },
  {
    title: 'Advertising',
    body: 'A promotion system where businesses get featured posts and campaigns pushed straight to the community.',
    tiers: ['Single features', 'Multi-post campaigns', 'Ongoing monthly partnerships'],
  },
  {
    title: 'Partnerships',
    body: 'Connecting members and businesses for collaborations — co-marketing, referrals, hires, and joint projects that ship.',
  },
]

/* The categories members see in the categories column of the Coeso Discord. */
const DISCORD_CATEGORIES = [
  'Sales (HTS)',
  'Marketing',
  'Service/SaaS',
  'Social Media',
  'Ecommerce',
  'Trading',
  'Clothing Brand',
  'Finance',
]

/* Sits in the gutter beside the hero headline on wide screens, where the
   centred title would otherwise leave the right side empty. */
const SNAPSHOT = [
  ['4,000+', 'members inside the Discord'],
  ['3', 'areas: sales, advertising, partnerships'],
  ['$29', 'per month, cancel anytime'],
]

const MARQUEE = [
  'Sales',
  'Advertising',
  'Partnerships',
  'Coeso Stage',
  'Offers Board',
  'Roster',
  '4,000+ members',
  'Free to join',
]

const MOVES = [
  [
    'Join the Discord',
    'One invite puts you in the room with 4,000+ agency owners, freelancers and businesses.',
  ],
  [
    'Show up and be useful',
    'Post in the rooms, catch Coeso Stage live, and put your promotion in front of the community.',
  ],
  [
    'Make your next move',
    'Turn a conversation into an introduction, a partnership or a closed deal — then share the win.',
  ],
]

const STAGE_POINTS = [
  ['Career & recruiting talks', 'how teams actually hire, retain, and level up.'],
  ['Growth topics', 'pipelines, pricing, positioning, and scaling past the plateau.'],
  ['Live Q&A', 'questions answered by the people doing the work.'],
]

/* One quote set, anonymised and visibly unapproved until members sign off.
   The last two carry the labels they had on the original site. */
type Quote = { quote: string; role: string; label?: string }

const QUOTES: Quote[] = [
  {
    quote:
      'The promotions paid for themselves — one featured post turned into two discovery calls the same week.',
    role: 'Agency owner',
  },
  {
    quote:
      "First community where people share what's actually working in sales — not just highlight reels.",
    role: 'Freelancer',
  },
  {
    quote:
      "Came for the Stage talks, stayed for the partnerships. We've hired two freelancers from the community.",
    role: 'Studio founder',
  },
  {
    quote:
      'A conversation in Coeso turned into a warm introduction and a serious new-business call in the same week.',
    role: 'Agency owner',
    label: 'Identity withheld',
  },
  {
    quote:
      'A freelancer found a trusted delivery partner for a larger client brief — keeping the opportunity instead of turning it down.',
    role: 'Freelance member',
    label: 'Member win, Coeso',
  },
]

/* Slim, top-of-page banner so the paid Stage event keeps visibility
   now that the full announcement card is gone. */
function EventBar() {
  const passed = eventHasPassed()
  return (
    <div className="border-b border-cream/14 bg-moss">
      <div className="mx-auto flex max-w-site items-center justify-center gap-x-2 px-3.5 py-2 text-center text-xs max-[375px]:flex-col max-[375px]:gap-y-1.5 sm:px-4 sm:py-2.5 sm:text-left md:gap-x-3 md:px-6 md:text-[13px]">
        {/* Below `sm` the bar drops "Coeso". Under 375px the label and the
            ticket button stack instead of sharing a row: the row was fitting
            them by squeezing the label and pinning the pill to the padded
            edge, which clipped the gold dot on the narrowest phones.
            The row keeps the phone type size and gutters up to `md`, where the
            13px step has room for the full label and the price sentence on one
            line: at 640 the 13px row needed 577px inside 553px of space, so
            both texts wrapped and the dot and pill were pushed to the edge. */}
        <span className="flex min-w-0 items-start gap-1.5 font-medium text-cream sm:items-center sm:gap-2">
          <span
            aria-hidden="true"
            className="event-ping mt-[5px] size-1.5 shrink-0 rounded-full bg-gold sm:mt-0"
          />
          <span className="text-left text-balance sm:hidden">
            Stage Event · {EVENT_DATE_LABEL}
          </span>
          <span className="hidden sm:inline">
            Coeso Stage Event · {EVENT_DATE_LABEL}
          </span>
        </span>
        <span className="hidden text-cream sm:inline">
          {passed ? 'The session has wrapped.' : '$29/month membership includes it.'}
        </span>
        {/* Past its date the bar stops selling tickets and points at the
            record instead, so nobody is offered access to a finished session. */}
        {passed ? (
          <Link
            to="/archive"
            {...trackAttrs(EVENTS.archive, 'event-bar')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-deep px-2.5 py-1 whitespace-nowrap font-medium text-gold"
          >
            Stage archive
            <ArrowIcon size={14} />
          </Link>
        ) : (
          <a
            href={MEMBERSHIP_URL}
            target="_blank"
            rel="noopener"
            {...trackAttrs(EVENTS.membership, 'event-bar')}
            /* Gold only clears AA on deep (5.99:1), so the link carries its own
               deep pill inside the moss band (4.34:1 if it sat on moss). */
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-deep px-2.5 py-1 whitespace-nowrap font-medium text-gold"
          >
            Get a ticket
            <ArrowIcon size={14} />
          </a>
        )}
      </div>
    </div>
  )
}

function Hero() {
  const spot = useRef<HTMLDivElement>(null)

  /* Warm light follows the pointer across the hero on the original page. The
     offsets are measured against the glow layer itself, which now runs wider
     than the hero's text column so the light reaches the page edges. */
  const move = (event: MouseEvent<HTMLDivElement>) => {
    const layer = spot.current
    if (!layer) return
    const box = layer.getBoundingClientRect()
    layer.style.setProperty('--spot-x', `${event.clientX - box.left}px`)
    layer.style.setProperty('--spot-y', `${event.clientY - box.top}px`)
  }

  return (
    /* The hover surface is the full-width band, not the reading column, so the
       pointer light does not switch off when the pointer sits in the gutter. */
    <div className="group relative" onMouseMove={move}>
      <div ref={spot} aria-hidden="true" className="hero-spot" />

      <Section id="home" className="relative pt-16 pb-20 sm:pt-24">
        <Reveal className="relative">
          <aside className="absolute top-24 right-0 hidden w-[164px] text-left xl:block">
            <div className="rounded-card border border-cream/14 bg-deep/70 p-4 backdrop-blur">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-muted uppercase">
                At a glance
              </p>
              <dl className="mt-3.5 space-y-3">
                {SNAPSHOT.map(([value, label]) => (
                  <div key={label}>
                    <dt className="font-serif text-xl leading-none font-semibold text-gold">
                      {value}
                    </dt>
                    <dd className="mt-1 text-[11px] leading-snug text-muted">
                      {label}
                    </dd>
                  </div>
                ))}
              </dl>
              <a
                href={DISCORD}
                target="_blank"
                rel="noopener"
                {...trackAttrs(EVENTS.discordJoin, 'hero-snapshot')}
                className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-gold underline underline-offset-2"
              >
                Join free
                <ArrowIcon size={12} />
              </a>
            </div>
          </aside>

          <div className="mx-auto max-w-3xl text-center">
            <a
              href={DISCORD}
              target="_blank"
              rel="noopener"
              {...trackAttrs(EVENTS.discordJoin, 'hero-badge')}
              className="inline-flex items-center gap-2 rounded-full border border-cream/24 bg-deep/60 px-4 py-2 text-xs font-medium text-cream/85 backdrop-blur transition hover:border-gold/50 hover:text-cream"
            >
              <SparkIcon size={14} className="text-gold" />
              4,000+ members · Discord
              <ArrowIcon size={13} />
            </a>
            <h1 className="mt-7 font-serif text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.01em] text-balance sm:text-[3.8rem]">
              The <span className="text-gold">fastest-growing</span> community
              for people who run agencies.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-pretty text-cream/90">
              Coeso connects agency owners, freelancers, and businesses through
              one active Discord — closing deals, running promotions, and
              building real partnerships together.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Button
                href={MEMBERSHIP_URL}
                external
                data={trackAttrs(EVENTS.membership, 'hero')}
              >
                Become a member — $29/month
                <ArrowIcon />
              </Button>
              <Button
                href={DISCORD}
                external
                variant="ghost"
                data={trackAttrs(EVENTS.discordJoin, 'hero')}
              >
                Join the Discord free
              </Button>
            </div>
            <div className="mt-6">
              <Link
                to="/"
                hash="stage"
                className="tap-target gap-2 text-[15px] text-gold underline underline-offset-2"
              >
                Explore Coeso Stage
                <ArrowIcon />
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-faint xl:hidden">
              <span>4,000+ members</span>
              <span aria-hidden="true">·</span>
              <span>Free to join</span>
              <span aria-hidden="true">·</span>
              <span>$29/month membership</span>
            </div>
          </div>
        </Reveal>

        <Reveal className="relative mt-14" delay={120}>
          <DiscordPanel />
        </Reveal>
      </Section>
    </div>
  )
}

function About() {
  return (
    <Section id="about" className="py-20">
      <SectionHead
        eyebrow="About Coeso"
        title="An active Discord community built on three things."
        lede="Coeso is a working community, not a chatroom. Everything inside it runs on three core areas."
      />

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {ENGINES.map((engine, index) => (
          <Card
            key={engine.title}
            accent={index === 1 ? 'teal' : 'gold'}
            className="p-7"
          >
            <h3 className="font-serif text-xl font-semibold">{engine.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-cream/90">
              {engine.body}
            </p>
            {engine.tiers && (
              <>
                <div className="mt-5">
                  <Eyebrow>Tiers</Eyebrow>
                </div>
                <ul className="mt-2 space-y-1.5 text-[15px] text-cream/90">
                  {engine.tiers.map((tier) => (
                    <li key={tier} className="flex gap-2">
                      <span className="text-gold">·</span>
                      {tier}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        ))}
      </div>

      <div className="mt-5 rounded-card border border-cream/14 bg-deep p-7">
        <Eyebrow>Categories in the Coeso Discord</Eyebrow>
        <ul className="mt-4 flex flex-wrap gap-2.5">
          {DISCORD_CATEGORIES.map((category) => (
            <li
              key={category}
              className="rounded-full border border-cream/20 bg-moss/40 px-4 py-1.5 text-[15px] text-cream"
            >
              <span aria-hidden="true" className="mr-1.5 text-gold">
                #
              </span>
              {category}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

function Moves() {
  return (
    <section
      id="moves"
      className="border-y border-cream/14 bg-gradient-to-b from-moss/25 to-deep"
    >
      <div className="mx-auto max-w-site px-6 py-20">
        <SectionHead
          eyebrow="How it works"
          title="From joining to closing, in three moves."
        />

        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {MOVES.map(([title, body], index) => (
            <li key={title}>
              <Card className="h-full p-7">
                <span className="flex size-9 items-center justify-center rounded-full border border-gold/40 bg-gold/10 font-serif text-sm font-semibold text-gold">
                  {index + 1}
                </span>
                <h3 className="mt-4 font-serif text-xl font-semibold">{title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-cream/90">
                  {body}
                </p>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Products() {
  return (
    <Section id="products" className="py-20">
      <SectionHead
        eyebrow="What we are building"
        title="One community, more than one product."
        lede="Alongside the community, Coeso is building the tools its members keep asking for."
      />

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        <Card accent="gold" className="flex flex-col p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-gold">01</span>
            <Badge size="sm" dot>
              Live
            </Badge>
          </div>
          <h3 className="mt-4 font-serif text-xl font-semibold">
            Coeso Offers Board
          </h3>
          <p className="mt-3 grow text-[15px] leading-relaxed text-cream/90">
            Private job board for Coeso sales reps — find and apply to setter and
            closer offers.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              to="/offers-board"
              className={buttonClasses({ variant: 'ghost', size: 'sm' })}
            >
              Explore Coeso Offers Board
            </Link>
            <a
              href={OFFERS_BOARD}
              target="_blank"
              rel="noopener"
              {...trackAttrs(EVENTS.offersBoard, 'products')}
              className="tap-target text-[15px] text-gold underline underline-offset-2"
            >
              Open the board
            </a>
          </div>
        </Card>

        <Card accent="teal" className="flex flex-col p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-gold">02</span>
            <Badge size="sm" dot>
              Live
            </Badge>
          </div>
          <h3 className="mt-4 font-serif text-xl font-semibold">
            The Roster by Coeso
          </h3>
          <p className="mt-3 grow text-[15px] leading-relaxed text-cream/90">
            Run your roster like the pros do. Offers, clients, verticals and seats
            live in one workspace, with placement rate and bench time on demand and
            roles for owners, managers and reps. Free plan, no card needed to
            start.
          </p>
          <Link
            to="/roster"
            className={buttonClasses({
              variant: 'ghost',
              size: 'sm',
              className: 'mt-5 self-start',
            })}
          >
            Open The Roster by Coeso
          </Link>
        </Card>

        <Card accent="moss" className="flex flex-col p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-gold">03</span>
            <Badge tone="muted" size="sm">
              In build
            </Badge>
          </div>
          <h3 className="mt-4 font-serif text-xl font-semibold">
            Coeso Private Community
          </h3>
          <p className="mt-3 grow text-[15px] leading-relaxed text-cream/90">
            Reserved and still in build — there is no live version to open yet. The
            first look lands inside the Coeso Discord, ahead of any public release.
          </p>
          <span className="mt-5 text-sm text-muted">
            Not public yet — announced in Coeso first
          </span>
        </Card>
      </div>
    </Section>
  )
}

function Stage() {
  const passed = eventHasPassed()
  return (
    <section
      id="stage"
      className="border-y border-cream/14 bg-gradient-to-b from-moss/25 to-deep"
    >
      <div className="mx-auto grid max-w-site gap-14 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <SectionHead
            eyebrow="Coeso Stage"
            title="Live speakers, on stage inside the community."
            lede="The Coeso Stage hosts live speaker events for members — career and recruiting talks, growth topics, and honest sessions from people building agencies right now."
          />
          <ul className="mt-7 space-y-4">
            {STAGE_POINTS.map(([title, rest]) => (
              <li
                key={title}
                className="flex gap-3 text-[15px] leading-relaxed text-cream/90"
              >
                <CheckIcon />
                <span>
                  <strong className="text-cream">{title}</strong> — {rest}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6">
            <Link
              to="/archive"
              className="tap-target gap-2 text-[15px] text-gold underline underline-offset-2"
            >
              Browse the Stage archive
              <ArrowIcon />
            </Link>
          </p>
        </div>

        <Card tone="moss" accent="gold" className="p-8">
          <Eyebrow dot tone="cream">
            Flagship · Paid
          </Eyebrow>
          <h3 className="mt-4 font-serif text-2xl font-semibold">
            First paid Stage Event
          </h3>
          <p className="mt-3 text-[15px] leading-relaxed text-cream">
            {passed ? (
              <>
                The Stage went premium for the first paid session: longer talks
                and access reserved for ticket holders. It has wrapped.
              </>
            ) : (
              <>
                The Stage goes premium: a ticketed, flagship session with
                longer talks, and access reserved for ticket holders.{' '}
                {EVENT.lineup === 'pending'
                  ? 'The lineup is announced in Discord first.'
                  : 'The lineup is confirmed.'}
              </>
            )}
          </p>
          <ul className="mt-6 space-y-2.5 text-[15px] text-cream">
            <li>{EVENT_DATE_LABEL}</li>
            <li>
              Doors {EVENT.startsAt} · close {EVENT.endsAt}
            </li>
            <li>{EVENT.venue}</li>
            <li>
              {passed
                ? 'Paid ticket — $29/month membership included it'
                : 'Paid ticket — $29/month membership includes it'}
            </li>
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {passed ? (
              <Link
                to="/archive"
                className={buttonClasses({ size: 'sm' })}
                {...trackAttrs(EVENTS.archive, 'stage')}
              >
                Stage archive
              </Link>
            ) : (
              <Button
                href={MEMBERSHIP_URL}
                external
                data={trackAttrs(EVENTS.membership, 'stage')}
              >
                Get a ticket — $29
              </Button>
            )}
            <Link
              to="/stage-event"
              className={buttonClasses({ variant: 'ghost' })}
            >
              Event details
            </Link>
          </div>
        </Card>
      </div>
    </section>
  )
}

function Founder() {
  return (
    <Section id="founder" className="py-20">
      <SectionHead
        eyebrow="Meet the founder"
        title="Built by someone who wanted more than a network."
      />

      <div className="mt-12 grid gap-10 lg:grid-cols-[260px_1fr]">
        <Card className="p-7 text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-moss to-deep font-serif text-2xl font-semibold text-cream ring-2 ring-gold/40">
            AR
          </div>
          <h3 className="mt-4 font-serif text-lg font-semibold">AR (a1rymn)</h3>
          <div className="text-sm text-muted">Founder, Coeso</div>
        </Card>

        <blockquote className="space-y-5 text-[17px] leading-relaxed text-cream/90">
          <p>
            Coeso started as a small Discord server for agency owners trading
            advice — it&apos;s now grown into a community of 4,000+ members closing
            deals, running promotions, and building real partnerships together.
          </p>
          <p>
            I built Coeso because I wanted a place where agency owners could
            actually help each other grow, not just network for the sake of it.
            Every event, every promotion, every partnership inside Coeso exists to
            make that happen.
          </p>
        </blockquote>
      </div>
    </Section>
  )
}

function QuoteCard({
  item,
  accent,
}: {
  item: Quote
  accent?: 'gold' | 'teal'
}) {
  return (
    <Card accent={accent} className="flex flex-col p-7">
      <div aria-hidden="true" className="font-serif text-4xl leading-none text-gold">
        &ldquo;
      </div>
      <blockquote className="mt-2 grow text-[15px] leading-relaxed text-cream/90">
        {item.quote}
      </blockquote>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-muted">
          <strong className="block font-medium text-cream">{item.role}</strong>
          {item.label ?? 'Coeso member'}
        </span>
        <Badge size="sm">Pending approval</Badge>
      </div>
    </Card>
  )
}

function Proof() {
  return (
    <Section id="proof" className="pb-20">
      <SectionHead
        eyebrow="Social proof"
        title="What members are saying."
        lede="Wins shared in the community — kept anonymous until each member signs off."
      />

      <div className="mt-8 flex gap-3 rounded-card border border-cream/14 bg-deep p-4 text-sm leading-relaxed text-cream/90">
        <InfoIcon className="mt-0.5 shrink-0 text-gold" />
        <span>
          Approval-pending copy: every quote below is illustrative until members
          approve signed attribution. They&apos;ll be replaced with named quotes and
          verified outcomes as approvals come in.
        </span>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {QUOTES.map((item, index) => (
          <QuoteCard
            key={item.quote}
            item={item}
            accent={index % 2 ? 'teal' : 'gold'}
          />
        ))}
      </div>
    </Section>
  )
}

function Faq() {
  return (
    <Section id="faq" className="pb-20">
      <SectionHead
        eyebrow="FAQ"
        title="Questions, answered."
        lede="What people ask before they join — about the Discord, the membership, and what Coeso is building."
      />

      <div className="mt-10 space-y-3">
        {faqEntries().map((item, index) => (
          <details
            key={item.q}
            open={index === 0}
            className="group rounded-card border border-cream/14 bg-deep px-6 py-5 open:border-gold/40 open:bg-moss"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-lg font-semibold">
              {item.q}
              <span
                aria-hidden="true"
                className="shrink-0 text-xl leading-none text-cream/85 transition group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-cream">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </Section>
  )
}

function Home() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <EventBar />
        <Hero />
        <Marquee items={MARQUEE} />
        <About />
        <Moves />
        <Products />
        <Stage />
        <Founder />
        <Proof />
        <Faq />
        <CtaBand
          id="join"
          eyebrow="Join Coeso"
          title="Ready to grow with 4,000+ agency builders?"
          body="The Discord is free to join. A $29/month membership adds the paid Stage Event and every future Stage event — billed monthly, cancel anytime."
          note="Free Discord · $29/month membership includes the Stage Event"
          cta={{
            href: MEMBERSHIP_URL,
            label: 'Become a member — $29/month',
            data: trackAttrs(EVENTS.membership, 'join-band'),
          }}
        />
      </main>
      <SiteFooter />
    </div>
  )
}
