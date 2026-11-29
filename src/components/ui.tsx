import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'

import { Reveal } from './reveal'

/* Shared building blocks for the Coeso marketing site. */

/* ---------------- Buttons ---------------- */

const BUTTON_VARIANTS = {
  primary: 'bg-cream text-forest hover:opacity-90',
  ghost: 'border border-cream/24 text-cream hover:bg-cream/5',
} as const

const BUTTON_SIZES = {
  sm: 'px-5 py-2.5',
  md: 'px-6 py-3.5',
} as const

type ButtonVariant = keyof typeof BUTTON_VARIANTS
type ButtonSize = keyof typeof BUTTON_SIZES

/** Shared button styling, so router `Link`s can look like buttons. */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className = '',
}: {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
} = {}) {
  return `inline-flex items-center justify-center gap-2 rounded-full text-[15px] font-medium transition ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`
}

export function Button({
  href,
  children,
  variant = 'primary',
  size = 'md',
  external = false,
  className = '',
  data,
}: {
  href: string
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  external?: boolean
  className?: string
  /** Extra attributes, e.g. analytics `data-umami-*` hooks. */
  data?: Record<string, string>
}) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener' } : {})}
      {...data}
      className={buttonClasses({ variant, size, className })}
    >
      {children}
    </a>
  )
}

/* ---------------- Labels ---------------- */

/** Small uppercase section label. Cream, because `muted` does not clear AA
    on the moss cards it sometimes sits on. */
/* Labels are the mid tier, not body copy: muted clears AA on the page ground
   (6.02) and inside deep cards (5.07), but not on moss (3.68) — so moss cards
   opt up to cream (6.96). */
const EYEBROW_TONES = {
  muted: 'text-muted',
  cream: 'text-cream',
  gold: 'text-gold',
  teal: 'text-teal',
} as const

export function Eyebrow({
  children,
  dot = false,
  tone = 'muted',
}: {
  children: ReactNode
  dot?: boolean
  tone?: keyof typeof EYEBROW_TONES
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase ${EYEBROW_TONES[tone]}`}
    >
      {dot && <span className="size-1.5 rounded-full bg-gold" />}
      {children}
    </span>
  )
}

const BADGE_TONES = {
  gold: 'border-cream/24 text-gold',
  muted: 'border-cream/24 text-muted',
  teal: 'border-cream/24 text-teal',
  // For badges sitting on moss, where muted does not clear AA.
  cream: 'border-cream/24 text-cream',
} as const

const BADGE_SIZES = {
  sm: 'px-2.5 py-0.5 text-xs',
  md: 'px-3.5 py-1.5 text-xs font-medium tracking-wide',
  lg: 'px-3.5 py-1.5 text-sm',
} as const

/** Pill used for statuses: "Flagship · Paid access", "Pending approval", etc. */
export function Badge({
  children,
  tone = 'gold',
  size = 'md',
  dot = false,
  className = '',
}: {
  children: ReactNode
  tone?: keyof typeof BADGE_TONES
  size?: keyof typeof BADGE_SIZES
  dot?: boolean
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border ${BADGE_TONES[tone]} ${BADGE_SIZES[size]} ${className}`}
    >
      {dot && <span className="size-1.5 rounded-full bg-gold" />}
      {children}
    </span>
  )
}

/* ---------------- Layout ---------------- */

/** Page section with the shared container width and gutters. */
export function Section({
  id,
  children,
  className = '',
  reveal = true,
}: {
  id?: string
  children: ReactNode
  className?: string
  /** Fade the section in as it scrolls into view. */
  reveal?: boolean
}) {
  return (
    <section id={id} className={`mx-auto max-w-site px-6 ${className}`}>
      {reveal ? <Reveal>{children}</Reveal> : children}
    </section>
  )
}

const CARD_TONES = {
  deep: 'border-cream/14 bg-deep',
  moss: 'border-cream/24 bg-moss',
} as const

export function Card({
  children,
  tone = 'deep',
  accent,
  className = '',
}: {
  children: ReactNode
  tone?: keyof typeof CARD_TONES
  /** Coloured rule along the top edge, for a little colour on flat cards. */
  accent?: 'gold' | 'teal' | 'moss'
  className?: string
}) {
  /* The hover wash follows the pointer instead of sitting in one corner. */
  const trackSheen = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--sheen-x', `${event.clientX - box.left}px`)
    event.currentTarget.style.setProperty('--sheen-y', `${event.clientY - box.top}px`)
  }

  return (
    <div
      onPointerMove={trackSheen}
      className={`card-sheen rounded-card border transition duration-200 hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:hover:translate-y-0 ${
        accent ? `card-accent accent-${accent}` : ''
      } ${CARD_TONES[tone]} ${className}`}
    >
      {children}
    </div>
  )
}

export function SectionHead({
  eyebrow,
  title,
  lede,
  className = '',
}: {
  eyebrow: string
  title: string
  lede?: string
  className?: string
}) {
  return (
    <div className={className}>
      <Eyebrow tone="gold">{eyebrow}</Eyebrow>
      <h2 className="mt-3 max-w-2xl font-serif text-3xl font-semibold text-balance sm:text-[2.8rem] sm:leading-[1.1]">
        {title}
      </h2>
      <span
        aria-hidden="true"
        className="mt-4 block h-1 w-16 rounded-full bg-gradient-to-r from-gold to-teal"
      />
      {lede && (
        <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-cream/90">
          {lede}
        </p>
      )}
    </div>
  )
}

/* ---------------- Icons ---------------- */

type IconProps = { size?: number; className?: string }

function Icon({
  size = 18,
  strokeWidth = 2,
  className = '',
  children,
}: IconProps & { strokeWidth?: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

export function SparkIcon({ size, className }: IconProps) {
  return (
    <Icon size={size ?? 16} strokeWidth={1.8} className={className}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </Icon>
  )
}

export function ArrowIcon({ size, className }: IconProps) {
  return (
    <Icon size={size ?? 16} strokeWidth={2.2} className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  )
}

/** Decorative topic ribbon: the community's rooms and products, scrolling. */
export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items]
  return (
    <div
      aria-hidden="true"
      className="marquee border-y border-cream/14 bg-deep/70 py-3.5"
    >
      <div className="marquee-track">
        {row.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="flex items-center gap-7 pr-7 text-[11px] font-semibold tracking-[0.2em] whitespace-nowrap text-muted uppercase"
          >
            {item}
            <span className="size-1 rounded-full bg-gold/70" />
          </span>
        ))}
      </div>
    </div>
  )
}

export function CheckIcon({ size, className = '' }: IconProps) {
  return (
    <Icon
      size={size ?? 18}
      strokeWidth={2.2}
      className={`mt-1 shrink-0 text-gold ${className}`}
    >
      <path d="M20 6 9 17l-5-5" />
    </Icon>
  )
}

export function InfoIcon({ size, className }: IconProps) {
  return (
    <Icon size={size ?? 17} className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </Icon>
  )
}

export function UserIcon({ size, className }: IconProps) {
  return (
    <Icon size={size ?? 22} strokeWidth={1.8} className={className}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </Icon>
  )
}
