import { Link, createFileRoute } from "@tanstack/react-router";

import {
  Badge,
  Button,
  Card,
  CheckIcon,
  InfoIcon,
  UserIcon,
  buttonClasses,
} from "#/components/ui";
import {
  MEMBERSHIP_URL,
  PageHead,
  Panel,
  SiteFooter,
  SiteHeader,
} from "#/components/layout";
import { EVENTS, trackAttrs } from "#/lib/analytics";
import {
  EVENT,
  EVENT_DATE_LABEL,
  EVENT_TIME_LABEL,
  eventHasPassed,
} from "#/lib/event"
import { pageHead } from "#/lib/seo";
import { eventSchema, ldJson, siteOrigin } from "#/lib/structured-data";
import { Reveal } from "#/components/reveal";

export const Route = createFileRoute("/stage-event")({
  head: async () => {
    const page = await pageHead({
      path: "/stage-event",
      title:
        "Coeso Stage — First Paid Stage Event | Schedule, Speakers & Access",
      description:
        "Coeso's first paid Stage Event — live speaker sessions and Q&A inside the Discord. Date, schedule, lineup status, and paid access details.",
    })

    /* The event node for the page that documents it. */
    const origin = await siteOrigin()

    return {
      ...page,
      meta: [...page.meta, ldJson(eventSchema(origin))],
    }
  },
  component: StageEvent,
});

/* One timeline for the evening — times and content in a single place. */
const SCHEDULE = [
  [
    EVENT.startsAt,
    "Doors open & community welcome",
    "Meet the room and arrive with one useful question.",
  ],
  [
    "18:15",
    "Session 1 — growth talk",
    "Practical lessons on positioning, pipeline and agency growth.",
  ],
  [
    "19:00",
    "Break & networking room",
    "Split rooms for intros and follow-ups.",
  ],
  [
    "19:20",
    "Session 2 — career & recruiting talk",
    "How teams actually hire, retain, and level up.",
  ],
  [
    "20:00",
    "Live Q&A with the speakers",
    "Bring a real challenge; leave with a clearer next move.",
  ],
  [EVENT.endsAt, "Close & after-room", "Open hangout for ticket holders."],
];

const INCLUDED = [
  "Both live sessions, in full",
  "Live Q&A with the speakers",
  "Networking rooms with attendees",
  "Stage channel reserved for ticket holders",
  "Session notes in the archive afterwards",
];

function StageEvent() {
  const passed = eventHasPassed()

  return (
    <div className="min-h-screen">
      <SiteHeader active="stage" />

      <main>
        <PageHead
          crumbs={[
            { label: "Home", to: "/" },
            { label: "Coeso Stage", to: "/", hash: "stage" },
            { label: "First paid event" },
          ]}
          label={
            passed ? (
              <Badge dot>Wrapped · {EVENT_DATE_LABEL}</Badge>
            ) : (
              <Badge dot>Flagship · Paid access</Badge>
            )
          }
          title="Coeso Stage: the first paid event."
          lede={
            passed
              ? `Wrapped — the first paid session ran ${EVENT_DATE_LABEL}, ${EVENT_TIME_LABEL}. This page stays up as the record of the evening, and the recap lands in the Stage archive.`
              : `Live inside the Discord — deeper talks, a structured agenda, and Q&A reserved for ticket holders. ${EVENT_DATE_LABEL}, ${EVENT_TIME_LABEL}. Built for agency owners, freelancers, and the businesses that work with them.`
          }
        >
          {/* Once the date has passed the page is a record, so the ticket CTA
              becomes the archive and the membership keeps its own label. */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {passed ? (
              <>
                <Link
                  to="/archive"
                  className={buttonClasses()}
                  {...trackAttrs(EVENTS.archive, "event-header")}
                >
                  Stage archive
                </Link>
                <Button
                  href={MEMBERSHIP_URL}
                  external
                  variant="ghost"
                  data={trackAttrs(EVENTS.membership, "event-header")}
                >
                  Join the membership — $29/month
                </Button>
              </>
            ) : (
              <>
                <Button
                  href={MEMBERSHIP_URL}
                  external
                  data={trackAttrs(EVENTS.membership, "event-header")}
                >
                  Get a ticket — $29
                </Button>
                <Link
                  to="/archive"
                  className={buttonClasses({ variant: "ghost" })}
                >
                  Stage archive
                </Link>
              </>
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Badge tone="muted" size="lg">
              {EVENT_DATE_LABEL}
            </Badge>
            <Badge tone="muted" size="lg">
              {EVENT_TIME_LABEL}
            </Badge>
            <Badge tone="muted" size="lg">
              {EVENT.venue}
            </Badge>
          </div>
        </PageHead>

        <div className="mx-auto grid max-w-site gap-6 px-6 pb-16 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <Reveal>
              <Panel
                id="schedule"
                title="Schedule"
                sub={
                  passed
                    ? "Run of show as it ran on the night."
                    : "Draft run of show — final times and session order are posted in Discord before the event."
                }
              >
                <ul className="divide-y divide-cream/14">
                  {SCHEDULE.map(([time, title, note]) => (
                    <li
                      key={time}
                      className="grid grid-cols-[64px_1fr] gap-4 py-3.5 first:pt-0 last:pb-0"
                    >
                      <time className="text-sm font-medium text-gold">
                        {time}
                      </time>
                      <div>
                        <span className="block text-[15px] font-medium">
                          {title}
                        </span>
                        <span className="mt-0.5 block text-sm text-cream/90">
                          {note}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            </Reveal>

            <Reveal delay={80}>
              <Panel
                id="speakers"
                title="Speakers"
                sub={
                  EVENT.lineup === "pending"
                    ? "Lineup pending — these slots fill in with confirmed names, roles, headshots, and final session titles."
                    : "Lineup confirmed — names, roles and final session titles are set."
                }
              >
                <div className="grid gap-5 sm:grid-cols-3">
                  {[0, 1, 2].map((slot) => (
                    <Card key={slot} className="p-5 text-center">
                      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-moss">
                        <UserIcon size={26} />
                      </div>
                      <div className="mt-3 text-[15px] font-medium">
                        Lineup pending
                      </div>
                      <div className="text-sm text-muted">
                        Role to be confirmed
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        Session title TBA
                      </p>
                    </Card>
                  ))}
                </div>

                <div className="mt-6 flex gap-3 rounded-xl border border-cream/14 p-4 text-sm text-cream/90">
                  <InfoIcon className="mt-0.5 shrink-0 text-gold" />
                  <span>
                    Confirmed speakers are announced in Discord first, then
                    swapped into these slots — names, roles, headshots, and
                    final session titles.
                  </span>
                </div>
              </Panel>
            </Reveal>
          </div>

          <aside>
            <Card tone="moss" className="p-7 lg:sticky lg:top-24">
              <Badge tone="cream">
                {passed ? "Membership" : "Paid access"}
              </Badge>
              <div className="mt-4 font-serif text-2xl font-semibold">
                $29/month
                <span className="mt-1.5 block font-sans text-sm font-normal text-cream">
                  {passed
                    ? "Billed monthly, cancel anytime — the membership also covers future Stage events"
                    : "Membership includes this event — billed monthly, cancel anytime"}
                </span>
              </div>

              <ul className="mt-6 space-y-2.5 text-[15px] text-cream">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex gap-3">
                    <CheckIcon />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <Button
                href={MEMBERSHIP_URL}
                external
                className="mt-7 w-full"
                data={trackAttrs(EVENTS.membership, "event-aside")}
              >
                {passed
                  ? "Join the membership — $29/month"
                  : "Buy ticket — $29"}
              </Button>
              <p className="mt-3 text-xs leading-relaxed text-cream">
                Secure checkout by Whop. Your receipt and access instructions
                arrive by email right after payment.
              </p>
            </Card>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
