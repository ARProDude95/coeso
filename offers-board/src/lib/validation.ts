import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const offerInput = z.object({
  title: text(140),
  company: text(120),
  role_type: z.enum(["setter", "closer", "both"]),
  commission: text(140),
  pay_type: text(80),
  description: text(4000),
  requirements: z.string().trim().max(4000).default(""),
  featured: z.boolean().default(false),
  /** Optional last day that takes applications; an empty field means none. */
  closes_at: z
    .union([
      z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date"),
      z.literal(""),
      z.null(),
    ])
    .transform((value) => (value ? value : null))
    .default(null),
});

export const applicationInput = z.object({
  offer_id: text(80),
  name: text(120),
  email: z
    .string()
    .trim()
    .min(3)
    .max(200)
    .regex(EMAIL, "Enter a valid email address"),
  discord: text(80),
  experience: text(400),
  availability_hours: z.coerce.number().int().min(1).max(80),
  message: z.string().trim().max(2000).default(""),
});

/** What a signed-in member fills in: the account supplies name and offer. */
export const memberApplicationInput = z.object({
  email: z
    .string()
    .trim()
    .min(3)
    .max(200)
    .regex(EMAIL, "Enter a valid email address"),
  discord: text(80),
  experience: text(400),
  availability_hours: z.coerce.number().int().min(1).max(80),
  message: z.string().trim().max(2000).default(""),
});

export const accountInput = z.object({
  username: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9._-]{3,30}$/,
      "Use 3–30 letters, numbers, dots, dashes or underscores",
    ),
  role: z.enum(["admin", "viewer"]).default("viewer"),
});

/**
 * Profile links are typed by hand, so a bare `loom.com/share/abc` is accepted
 * and given a scheme. Anything that still does not look like a host is refused.
 */
const profileLink = z
  .string()
  .trim()
  .max(300)
  .default("")
  .transform((value) =>
    value && !/^https?:\/\//i.test(value) ? `https://${value}` : value,
  )
  .refine(
    (value) => value === "" || /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(value),
    "Use a link like loom.com/share/abc",
  );

export const profileInput = z.object({
  display_name: z.string().trim().max(80).default(""),
  headline: z.string().trim().max(120).default(""),
  bio: z.string().trim().max(1200).default(""),
  experience: z.string().trim().max(3000).default(""),
  /** Comma-separated list; the page splits it into pills. */
  skills: z.string().trim().max(300).default(""),
  location: z.string().trim().max(80).default(""),
  loom_url: profileLink,
  website_url: profileLink,
});

export const applicationStatusInput = z.object({
  status: z.enum(["new", "reviewing", "shortlisted", "hired"]),
});

/** Money is typed in whole currency units and stored as cents. */
const money = (max: number) => z.coerce.number().finite().min(0).max(max);

/** What the owner records once an application is hired. */
export const placementInput = z.object({
  application_id: text(80),
  commission_earned: money(10_000_000),
  contract_value: money(100_000_000),
  start_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date"),
  still_in_role: z.boolean().default(true),
});

export type OfferInput = z.infer<typeof offerInput>;
export type ApplicationInput = z.infer<typeof applicationInput>;
export type PlacementInput = z.infer<typeof placementInput>;
export type MemberApplicationInput = z.infer<typeof memberApplicationInput>;
export type AccountInput = z.infer<typeof accountInput>;
export type ProfileInput = z.infer<typeof profileInput>;
