import { getDb } from "./db";
import { getSetting, logAudit, setSetting } from "./store";

/**
 * A realistic preview board.
 *
 * Production has no applications and only a handful of offers, which makes it
 * impossible to review the control room: pagination, the ageing column, the
 * status menu and the placement ledger all render empty. This fills a
 * throwaway environment with the kind of data the owner actually sees.
 *
 * It refuses to run on a board that already has applications, so it cannot
 * bury real rows. The marker in `settings` makes a second click a no-op.
 */

const MARKER = "demo_seed_v1";

interface DemoOffer {
  title: string;
  company: string;
  role_type: "setter" | "closer" | "both";
  commission: string;
  pay_type: string;
  description: string;
  requirements: string;
  featured: number;
  /** Days ago it was posted. */
  posted: number;
  closesIn: number | null;
}

const OFFERS: DemoOffer[] = [
  {
    title: "High-ticket closer — B2B SaaS",
    company: "Northwind Growth",
    role_type: "closer",
    commission: "18% of contract value",
    pay_type: "Commission only",
    description:
      "We book 40+ qualified demos a month for a $2.4k/mo retention platform aimed at agencies. You take the demos, run a structured discovery call and close on a two-call cycle.",
    requirements:
      "12+ months closing B2B deals over Zoom\nComfortable with a 2-call close\nReliable wired connection",
    featured: 1,
    posted: 3,
    closesIn: 18,
  },
  {
    title: "Setter for a coaching offer (warm inbound)",
    company: "Halden & Co",
    role_type: "setter",
    commission: "$120 per held call + 2% deal bonus",
    pay_type: "Base + commission",
    description:
      "All leads are inbound from a paid funnel — no cold calling. Qualify, book, and hand off to two senior closers. Target is 12 booked calls per week.",
    requirements:
      "Comfortable on the phone for 4–5 hours a day\nSets 12+ calls per week\nWrites clean call notes",
    featured: 0,
    posted: 6,
    closesIn: 11,
  },
  {
    title: "Full-cycle sales — DTC brand launch",
    company: "Palewood",
    role_type: "both",
    commission: "20% first order, 5% recurring for 6 months",
    pay_type: "Commission only",
    description:
      "One product, one market, one quarter. You own outreach through close for a DTC skincare launch, working directly with the founders.",
    requirements:
      "Can build and run a small outbound list yourself\nAvailable 20+ hours per week\nDTC or e-commerce a plus",
    featured: 0,
    posted: 9,
    closesIn: null,
  },
  {
    title: "Closer — solar, pre-set appointments",
    company: "Lumen Field Energy",
    role_type: "closer",
    commission: "$900 per install + weekly draw",
    pay_type: "Base + commission",
    description:
      "Two appointments per day, pre-set and confirmed by our in-house setting team. In-home and Zoom track available.",
    requirements:
      "Previous solar, home improvement or insurance closing\nCan travel within your metro\nComfortable with a same-day close",
    featured: 0,
    posted: 14,
    closesIn: 4,
  },
  {
    title: "Setter — agency retainers (US hours)",
    company: "Coeso Talent",
    role_type: "setter",
    commission: "$75 per qualified meeting",
    pay_type: "Commission only",
    description:
      "Outbound to agency owners for a $3k/mo white-label fulfilment service. Lists, dialler and opener scripts are supplied; you refine the pitch.",
    requirements:
      "Available 4 hours/day overlap with US Eastern\nComfortable with 100+ dials per day\nGood written English",
    featured: 0,
    posted: 21,
    closesIn: null,
  },
  {
    title: "Closer — partnerships programme",
    company: "Ridgeline Partners",
    role_type: "closer",
    commission: "12% of first-year fees",
    pay_type: "Commission only",
    description:
      "Warm intros only: our partnerships team qualifies every lead before it reaches you. You run the call, scope the engagement and close with a founder on stand-by.",
    requirements:
      "Experience selling services or consulting\nCan run a scoping call without a script\nWrites proposals the same day",
    featured: 0,
    posted: 30,
    closesIn: 2,
  },
  {
    title: "Setter — fintech outbound (EU hours)",
    company: "Bracken Financial",
    role_type: "setter",
    commission: "$60 per booked demo",
    pay_type: "Base + commission",
    description:
      "Outbound into finance teams at mid-market companies. You get a dedicated list, a CRM seat and a weekly target of ten demos.",
    requirements:
      "Fluent written English\nTwo years of outbound experience\nAvailable 9–17 CET",
    featured: 0,
    posted: 45,
    closesIn: null,
  },
  // Already past its closing day: the sweep closes it on the next admin load.
  {
    title: "Closer — luxury travel (seasonal)",
    company: "Verdant Voyages",
    role_type: "closer",
    commission: "9% of booking value",
    pay_type: "Commission only",
    description:
      "Seasonal closing role for a luxury travel operator. Warm enquiries only, with an in-house concierge team handling logistics.",
    requirements:
      "Luxury or hospitality sales experience\nComfortable with high-ticket enquiries",
    featured: 0,
    posted: 40,
    closesIn: -3,
  },
];

interface DemoApplication {
  name: string;
  email: string;
  discord: string;
  experience: string;
  hours: number;
  message: string;
  status: "new" | "reviewing" | "shortlisted" | "hired";
  offer: number;
  daysAgo: number;
  placement?: { commission: number; contract: number; startDaysAgo: number; inRole: boolean };
}

const APPLICATIONS: DemoApplication[] = [
  {
    name: "Jordan Blake",
    email: "jordan.blake@example.com",
    discord: "jordanb",
    experience: "3 years closing B2B SaaS at a Series A startup; 2-call close, $14k ACV.",
    hours: 30,
    message: "I have run this exact motion for two years. Happy to send a Loom.",
    status: "shortlisted",
    offer: 0,
    daysAgo: 2,
  },
  {
    name: "Priya Raman",
    email: "priya.raman@example.com",
    discord: "priyar",
    experience: "Setter for two coaching businesses, 15 booked calls a week average.",
    hours: 25,
    message: "Currently setting for a coaching offer and looking for a second client.",
    status: "new",
    offer: 1,
    daysAgo: 1,
  },
  {
    name: "Marcus Feld",
    email: "marcus.feld@example.com",
    discord: "mfeld",
    experience: "Full-cycle DTC sales, launched two skincare brands on TikTok Shop.",
    hours: 40,
    message: "",
    status: "reviewing",
    offer: 2,
    daysAgo: 5,
  },
  {
    name: "Elena Sokolova",
    email: "elena.sokolova@example.com",
    discord: "elenas",
    experience: "Solar closing in Texas, 6–8 installs a month from pre-set appointments.",
    hours: 35,
    message: "Relocating to a new metro next month, so I can take a fresh territory.",
    status: "new",
    offer: 3,
    daysAgo: 4,
  },
  {
    name: "Tobias Nyman",
    email: "tobias.nyman@example.com",
    discord: "tobiasn",
    experience: "Agency setter, 120 dials a day, comfortable with US Eastern hours.",
    hours: 20,
    message: "",
    status: "new",
    offer: 4,
    daysAgo: 8,
  },
  {
    name: "Sam Okafor",
    email: "sam.okafor@example.com",
    discord: "samok",
    experience: "Consulting sales for a boutique firm, closed $400k last year.",
    hours: 30,
    message: "Strong scoping calls, weak at follow-up — working on it.",
    status: "shortlisted",
    offer: 5,
    daysAgo: 12,
  },
  {
    name: "Dana Whitfield",
    email: "dana.whitfield@example.com",
    discord: "danaw",
    experience: "Fintech outbound for two years, ten demos a week.",
    hours: 40,
    message: "",
    status: "new",
    offer: 6,
    daysAgo: 20,
  },
  {
    name: "Ravi Patel",
    email: "ravi.patel@example.com",
    discord: "ravip",
    experience: "SaaS closer, $18k ACV, two-call close, 34% close rate.",
    hours: 30,
    message: "Available to start next week.",
    status: "hired",
    offer: 0,
    daysAgo: 34,
    placement: { commission: 3200, contract: 28800, startDaysAgo: 21, inRole: true },
  },
  {
    name: "Nadia Haddad",
    email: "nadia.haddad@example.com",
    discord: "nadiah",
    experience: "Coaching setter, 12+ calls a week, strong written English.",
    hours: 25,
    message: "",
    status: "reviewing",
    offer: 1,
    daysAgo: 27,
  },
  {
    name: "Lucas Meyer",
    email: "lucas.meyer@example.com",
    discord: "lucasm",
    experience: "DTC outbound and influencer outreach for a supplement brand.",
    hours: 20,
    message: "I can start part-time immediately.",
    status: "new",
    offer: 2,
    daysAgo: 31,
  },
  {
    name: "Grace Lin",
    email: "grace.lin@example.com",
    discord: "gracel",
    experience: "Solar closing, 4–6 installs a month, comfortable travelling.",
    hours: 40,
    message: "",
    status: "shortlisted",
    offer: 3,
    daysAgo: 16,
  },
  {
    name: "Owen Carter",
    email: "owen.carter@example.com",
    discord: "owenc",
    experience: "Agency setter for a white-label studio, 100+ dials a day.",
    hours: 20,
    message: "US Eastern overlap is easy for me.",
    status: "hired",
    offer: 4,
    daysAgo: 60,
    placement: { commission: 1500, contract: 9000, startDaysAgo: 48, inRole: false },
  },
];

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function isoDayFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

export type DemoSeedResult =
  | {
      ok: true;
      offers: number;
      applications: number;
      placements: number;
      alreadySeeded: boolean;
    }
  | { ok: false; error: "not_empty" };

export async function seedDemoBoard(actor: string): Promise<DemoSeedResult> {
  const db = await getDb();

  if (await getSetting(MARKER)) {
    return { ok: true, offers: 0, applications: 0, placements: 0, alreadySeeded: true };
  }

  const existing = await db.query("SELECT COUNT(*) AS count FROM applications");
  if (Number(existing.rows[0]?.count ?? 0) > 0) {
    return { ok: false, error: "not_empty" };
  }

  const offerIds: string[] = [];
  for (const offer of OFFERS) {
    const id = crypto.randomUUID();
    offerIds.push(id);
    await db.query(
      `INSERT INTO offers (
         id, title, company, role_type, commission, pay_type, description,
         requirements, status, featured, closes_at, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
      [
        id,
        offer.title,
        offer.company,
        offer.role_type,
        offer.commission,
        offer.pay_type,
        offer.description,
        offer.requirements,
        offer.featured,
        offer.closesIn === null ? null : isoDayFromNow(offer.closesIn),
        isoDaysAgo(offer.posted),
      ],
    );
  }

  let placements = 0;
  for (const application of APPLICATIONS) {
    const id = crypto.randomUUID();
    const createdAt = isoDaysAgo(application.daysAgo);
    await db.query(
      `INSERT INTO applications (
         id, offer_id, name, email, discord, experience, availability_hours,
         message, status, account_id, account_username, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, '', ?)`,
      [
        id,
        offerIds[application.offer],
        application.name,
        application.email,
        application.discord,
        application.experience,
        application.hours,
        application.message,
        application.status,
        createdAt,
      ],
    );

    if (application.placement) {
      const startDate = new Date(Date.now() - application.placement.startDaysAgo * 86_400_000)
        .toISOString()
        .slice(0, 10);
      await db.query(
        `INSERT INTO placements (
           id, application_id, offer_id, commission_cents, contract_cents,
           start_date, still_in_role, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          id,
          offerIds[application.offer],
          Math.round(application.placement.commission * 100),
          Math.round(application.placement.contract * 100),
          startDate,
          application.placement.inRole ? 1 : 0,
          createdAt,
          createdAt,
        ],
      );
      placements += 1;
    }
  }

  await setSetting(MARKER, new Date().toISOString());
  await logAudit({
    actor,
    action: "demo.seeded",
    target: "board",
    detail: `${OFFERS.length} offers · ${APPLICATIONS.length} applications`,
  });

  return {
    ok: true,
    offers: OFFERS.length,
    applications: APPLICATIONS.length,
    placements,
    alreadySeeded: false,
  };
}
