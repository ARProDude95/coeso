import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";

import { Badge, Button, Card, Eyebrow, buttonClasses } from "#/components/ui";
import { DISCORD, PageHead, SiteFooter, SiteHeader } from "#/components/layout";
import { EVENT_DATE_LABEL, eventHasPassed, eventStatus } from "#/lib/event"
import { pageHead } from "#/lib/seo";
import { Reveal } from "#/components/reveal";

export const Route = createFileRoute("/archive")({
  head: () =>
    pageHead({
      path: "/archive",
      title: "Coeso Stage Archive — Past sessions, recaps & takeaways",
      description:
        "Browse Coeso Stage sessions by topic — growth, recruiting, and agency operations. Recaps and notes published after each event.",
    }),
  component: Archive,
});

const FILTERS = [
  { id: "all", label: "All" },
  { id: "growth", label: "Growth" },
  { id: "recruiting", label: "Recruiting" },
  { id: "agency-operations", label: "Agency Operations" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

const SESSIONS = [
  {
    number: "Session 01",
    title: "The first paid Coeso Stage Event",
    body: "Flagship evening inside the Discord: two prepared talks covering growth and hiring, live Q&A, and networking rooms for ticket holders. Lineup and final times are confirmed in Discord.",
    topics: ["growth", "recruiting"],
    tags: ["Growth", "Recruiting"],
  },
];

function Archive() {
  const [active, setActive] = useState<FilterId>("all");

  const visible =
    active === "all"
      ? SESSIONS
      : SESSIONS.filter((session) => session.topics.includes(active));

  const activeLabel =
    FILTERS.find((filter) => filter.id === active)?.label ?? "topic";

  return (
    <div className="min-h-screen">
      <SiteHeader active="stage" />

      <main>
        <PageHead
          crumbs={[
            { label: "Home", to: "/" },
            { label: "Coeso Stage", to: "/", hash: "stage" },
            { label: "Archive" },
          ]}
          label={<Eyebrow>Stage archive</Eyebrow>}
          title="Every session, in one place."
          lede={
            eventHasPassed()
              ? `Browsable recaps of Coeso Stage events — filter by topic, open the notes, and catch what you missed. Session 01 ran ${EVENT_DATE_LABEL}; its recap lands here.`
              : `Browsable recaps of Coeso Stage events — filter by topic, open the notes, and catch what you missed. Session 01 runs ${EVENT_DATE_LABEL}; its recap lands here straight after.`
          }
        />

        <section className="mx-auto max-w-site px-6 pb-16">
          <div
            role="group"
            aria-label="Filter sessions by topic"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="mr-1 text-sm text-muted">Topic</span>
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active === filter.id}
                onClick={() => setActive(filter.id)}
                className={`rounded-full px-4 py-1.5 text-sm transition ${
                  active === filter.id
                    ? "bg-cream text-forest"
                    : "border border-cream/24 text-muted hover:bg-cream/5"
                }`}
              >
                {filter.label}
              </button>
            ))}
            <span className="ml-2 text-sm text-muted">
              {visible.length} {visible.length === 1 ? "session" : "sessions"}
            </span>
          </div>

          <div className="mt-8 space-y-5">
            {visible.map((session) => (
              <Reveal key={session.number}>
                <Card className="p-7 sm:p-8">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-gold">
                      {session.number}
                    </span>
                    <Badge tone="muted" size="sm">
                      {`${eventStatus()} · ${EVENT_DATE_LABEL}`}
                    </Badge>
                    <Badge size="sm">Paid access</Badge>
                  </div>

                  <h3 className="mt-3 font-serif text-2xl font-semibold">
                    {session.title}
                  </h3>
                  <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-cream/90">
                    {session.body}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {session.tags.map((tag) => (
                      <Badge key={tag} tone="muted" size="sm">
                        {tag}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-6 rounded-xl border border-cream/14 p-4">
                    <span className="text-xs font-medium tracking-wide text-gold uppercase">
                      Recap coming after the session
                    </span>
                    <p className="mt-2 text-sm leading-relaxed text-cream/90">
                      Replay, notes, and takeaways will be published here once
                      the session wraps — no assets exist yet, so nothing is
                      posted prematurely.
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      to="/stage-event"
                      className={buttonClasses({ size: "sm" })}
                    >
                      Event details
                    </Link>
                    <Button href={DISCORD} external size="sm" variant="ghost">
                      Get access
                    </Button>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>

          {visible.length === 0 && (
            <div className="mt-10 rounded-card border border-cream/14 bg-deep p-10 text-center">
              <h3 className="font-serif text-xl font-semibold">
                No {activeLabel} sessions archived yet
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-cream/90">
                The archive fills in after each Stage session runs — filter
                across topics or check back after the event.
              </p>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
