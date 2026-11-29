import { useEffect, useRef, useState } from 'react'

import { watchInView } from '../lib/in-view'
import { EVENTS, trackAttrs } from '../lib/analytics'
import { DISCORD } from './layout'
import { ArrowIcon } from './ui'

/* Discord preview, rebuilt from the original Coeso page: server rail,
   channel list, chat and member list. Clicking a channel opens its own
   topic and conversation. */

/* Servers beside Coeso in the rail, each with its unread count. */
const SERVERS = [
  { initial: 'D', unread: 12, color: 'bg-dc-blurple' },
  { initial: 'F', unread: 3, color: 'bg-dc-green' },
  { initial: 'S', unread: 7, color: 'bg-gold' },
]

type Message = { initials: string; name: string; time: string; body: string }

type Channel = {
  id: string
  name: string
  topic: string
  messages?: Message[]
}

/* Channels with a conversation carry one; the rest show their topic and
   point back to #general rather than inventing chatter. */
const CHANNELS: Channel[] = [
  {
    id: 'welcome',
    name: 'welcome',
    topic:
      'Start here: what Coeso is, how the rooms work, and where to introduce yourself.',
    messages: [
      {
        initials: 'CV',
        name: 'Cyrus Vakil',
        time: '3:04 AM',
        body: 'Welcome in — introduce yourself in #introduce · yourself and grab your roles in #claim · roles.',
      },
      { initials: 'ST', name: 'Sam_tecg', time: '3:06 AM', body: 'Hey fam' },
    ],
  },
  {
    id: 'announcements',
    name: 'announcements',
    topic: 'Community and product news — one post per update.',
    messages: [
      {
        initials: 'AR',
        name: 'Aaryaman',
        time: '2:10 AM',
        body: 'Stage event details are pinned in #ticket. The $29/month membership includes access.',
      },
      {
        initials: 'AR',
        name: 'Aaryaman',
        time: '2:12 AM',
        body: 'Offers Board is open to reps — ask in #offer-announcement for the link.',
      },
    ],
  },
  {
    id: 'courses',
    name: 'courses · wip',
    topic: 'Training being built for members. Nothing published here yet.',
  },
  {
    id: 'resources',
    name: 'resources',
    topic: 'Playbooks, recordings and templates shared by members.',
  },
  {
    id: 'promo',
    name: 'promo · partnerships',
    topic: 'Featured posts, campaigns, and partnership requests.',
    messages: [
      {
        initials: 'AD',
        name: 'Adam',
        time: '1:48 AM',
        body: 'Running a featured post for a home services offer next week — DM me if you want the slot.',
      },
      {
        initials: 'IL',
        name: '.ilya',
        time: '1:52 AM',
        body: 'Multi-post campaigns are the ones that convert. Two weeks minimum.',
      },
    ],
  },
  {
    id: 'introduce',
    name: 'introduce · yourself',
    topic: 'Say who you are, what you run, and what you need from the room.',
  },
  {
    id: 'claim-roles',
    name: 'claim · roles',
    topic: 'Pick the roles that unlock the rooms you care about.',
  },
  {
    id: 'ticket',
    name: 'ticket',
    topic:
      'Stage event access for members: doors, agenda, and the ticket-holder rooms.',
  },
  {
    id: 'sales-wins',
    name: 'sales-wins',
    topic: 'Closed deals and the reason they closed.',
  },
  {
    id: 'scripts',
    name: 'scripts',
    topic: 'Openers and rebuttals that are working right now.',
  },
  {
    id: 'offer-announcement',
    name: 'offer-announcement',
    topic: 'Open sales offers for Coeso reps — setters and closers.',
    messages: [
      {
        initials: 'AD',
        name: 'Adam',
        time: '4:24 AM',
        body: 'Looking for a closer on a home services offer — split is fair, DM me.',
      },
      {
        initials: 'CV',
        name: 'Cyrus Vakil',
        time: '4:31 AM',
        body: 'Two closers who came off the offers board are looking — sharing the link here in a minute.',
      },
      {
        initials: 'AD',
        name: 'Adam',
        time: '4:35 AM',
        body: 'HVAC closer needed. Home services, can start this week.',
      },
    ],
  },
  {
    id: 'sales-general',
    name: 'sales-general',
    topic: 'Day-to-day sales talk across offers and verticals.',
  },
  {
    id: 'sales-roleplays',
    name: 'sales-roleplays',
    topic: 'Practice calls and objection handling with other reps.',
  },
  {
    id: 'sales-talk',
    name: 'sales-talk',
    topic: 'What is working right now: scripts, offers, and objections.',
    messages: [
      {
        initials: 'J',
        name: 'Jason',
        time: '3:40 AM',
        body: 'Anyone closing on cold email right now? Reply rates are brutal this month.',
      },
      {
        initials: 'Z',
        name: 'Zayn',
        time: '3:44 AM',
        body: 'Switched to two-step offers — reply rate doubled. Happy to share the sequence.',
      },
    ],
  },
  {
    id: 'general',
    name: 'general',
    topic:
      'Open floor for founders to talk, brainstorm, share wins, and have real conversations about growing an agency.',
    messages: [
      { initials: 'ST', name: 'Sam_tecg', time: '3:04 AM', body: 'Hey fam' },
      {
        initials: 'Z',
        name: 'Zayn',
        time: '3:53 AM',
        body: 'I sent you a friend request',
      },
      {
        initials: 'AD',
        name: 'Adam',
        time: '4:24 AM',
        body: 'Looking for a closer on a home services offer — split is fair, DM me.',
      },
      {
        initials: 'J',
        name: 'Jason',
        time: '4:26 AM',
        body: 'What vertical is it in?',
      },
      {
        initials: 'AD',
        name: 'Adam',
        time: '4:27 AM',
        body: 'Home services — HVAC. I need someone who can start booking this week.',
      },
      {
        initials: 'CV',
        name: 'Cyrus Vakil',
        time: '4:31 AM',
        body: 'Two closers who came off the offers board are looking — sharing the link in here in a minute.',
      },
      {
        initials: 'IL',
        name: '.ilya',
        time: '4:33 AM',
        body: 'Drop it in #offer-announcement as well so it does not scroll away.',
      },
    ],
  },
  {
    id: 'ask-founders',
    name: 'ask · founders',
    topic: 'Questions for founders who have already shipped it.',
  },
  {
    id: 'apply-investing',
    name: 'apply · investing',
    topic: 'Investment and partnership applications from founders.',
  },
  {
    id: 'post-sales',
    name: 'post · sales',
    topic: 'Post what you are selling and what you need from the room.',
  },
]

const GROUPS = [
  {
    group: 'Start here',
    ids: ['general', 'welcome', 'announcements', 'courses', 'resources', 'promo'],
  },
  { group: 'Customise', ids: ['introduce', 'claim-roles'] },
  { group: 'Stages', ids: ['ticket'] },
  {
    group: 'Coeso Sales Reps Team',
    ids: [
      'offer-announcement',
      'sales-general',
      'sales-roleplays',
      'sales-talk',
      'sales-wins',
      'scripts',
    ],
  },
  {
    group: 'Founders Hub',
    ids: ['ask-founders', 'apply-investing', 'post-sales'],
  },
]

/* The phone strip opens on the channel the panel opens. #general leads it so
   the pressed chip is visible at the left edge instead of sitting fifteenth
   behind a sideways scroll; the sidebar keeps its own group order. */
const STRIP_ORDER = [
  'general',
  ...CHANNELS.map((channel) => channel.id).filter((id) => id !== 'general'),
]

/* Incoming chatter for the feed. Each channel loops through its own lines
   while it is open, so the window never goes still. */
type LiveLine = { initials: string; name: string; body: string }

const LIVE_SCRIPTS: Record<string, LiveLine[]> = {
  general: [
    { initials: 'MB', name: 'MarcusB', body: 'Introduced Adam to a closer — they are on a call now.' },
    { initials: 'PS', name: 'Priya.S', body: 'Anyone covering calls past 6pm EST next week? Need a hand with a launch.' },
    { initials: 'L', name: 'Luke', body: 'Campaign numbers are in #promo · partnerships if anyone wants to see them.' },
    { initials: 'K', name: 'Kian', body: 'Booked two calls off the same script this morning.' },
    { initials: 'E', name: 'Elena', body: 'Ran the same approach on a different vertical — held up fine.' },
  ],
  welcome: [
    { initials: 'ST', name: 'Sam_tecg', body: 'Welcome to the new faces — say what you run in #introduce · yourself.' },
    { initials: 'L', name: 'Luke', body: 'Grab roles in #claim · roles so the sales rooms show up for you.' },
  ],
  promo: [
    { initials: 'PS', name: 'Priya.S', body: 'One campaign slot left for next week if anyone wants it.' },
    { initials: 'IL', name: '.ilya', body: 'Monthly partnerships are outperforming one-offs for us.' },
  ],
  'offer-announcement': [
    { initials: 'RV', name: 'Ravi.Views', body: 'Closer needed on a solar offer — warm leads, calls already booked.' },
    { initials: 'SC', name: 'SupplierChen', body: 'Setter role open, remote, around 20 hours a week.' },
    { initials: 'A', name: 'Adam', body: 'Still looking for HVAC — can start this week.' },
  ],
  'sales-talk': [
    { initials: 'T', name: 'Tobi', body: 'Two-step offers are still the cleanest lift this month.' },
    { initials: 'MB', name: 'MarcusB', body: 'Keep getting “send me an email” — what is working for you?' },
    { initials: 'Z', name: 'Zayn', body: 'Ask for the calendar instead of the email. Works more often than not.' },
  ],
}

const MAX_MESSAGES = 10
const MAX_INCOMING = 8
const TYPING_MS = 800
const GAP_MS = 1800

const TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
})

/* The member list mirrors the real client: a role-coloured name, a small role
   pill beside it, and an optional one-line note under it — not a plain grey
   name. */
type Member = { initials: string; name: string; note?: string }
type MemberGroup = {
  label: string
  count: number
  color: string
  nameClass: string
  tag: string
  tagClass: string
  members: Member[]
  more?: number
}

const MEMBER_GROUPS: MemberGroup[] = [
  {
    label: 'Owner',
    count: 1,
    color: 'bg-gold',
    nameClass: 'text-gold',
    tag: 'OWNER',
    tagClass: 'bg-gold text-forest',
    members: [{ initials: 'AR', name: 'Aaryaman', note: 'Founder · Coeso' }],
  },
  {
    label: 'Partner',
    count: 7,
    color: 'bg-dc-blurple',
    nameClass: 'text-dc-blurple',
    tag: 'PARTNER',
    tagClass: 'bg-dc-blurple text-white',
    members: [
      { initials: 'IL', name: '.ilya', note: 'Home services offers' },
      { initials: 'L', name: 'Luke', note: 'Cold email closers' },
      { initials: 'N', name: 'NatanDavinci' },
      { initials: 'W', name: 'WaryJustice' },
      { initials: 'MK', name: 'Moe_K' },
      { initials: 'D', name: 'Dario' },
      { initials: 'PS', name: 'Priya.S', note: 'Launch week' },
    ],
  },
  {
    label: 'Elite',
    count: 5,
    color: 'bg-dc-link',
    nameClass: 'text-dc-link',
    tag: 'ELITE',
    tagClass: 'bg-dc-link text-forest',
    members: [
      { initials: 'CV', name: 'Cyrus Vakil', note: 'Closers on call' },
      { initials: 'J', name: 'Jason' },
      { initials: 'K', name: 'Kian', note: 'Booked two calls' },
      { initials: 'T', name: 'Tobi' },
      { initials: 'E', name: 'Elena' },
    ],
  },
  {
    label: 'Sales (HTS)',
    count: 203,
    color: 'bg-dc-green',
    nameClass: 'text-dc-green',
    tag: 'SALES',
    tagClass: 'bg-dc-green text-white',
    members: [
      { initials: 'SC', name: 'SupplierChen' },
      { initials: 'SM', name: 'Shadow Mind' },
      { initials: 'A', name: 'Adam', note: 'HVAC · hiring' },
      { initials: 'RV', name: 'Ravi.Views' },
      { initials: 'MB', name: 'MarcusB', note: 'Intros on request' },
    ],
    more: 198,
  },
]

/* Authors in the chat are members of the group they sit in, so a message can
   borrow the same name colour and role pill as the member list. */
type RoleTag = {
  tag: string
  tagClass: string
  nameClass: string
  color: string
}

const ROLE_BY_NAME: Record<string, RoleTag> = Object.fromEntries(
  MEMBER_GROUPS.flatMap((group) =>
    group.members.map((member) => [
      member.name,
      {
        tag: group.tag,
        tagClass: group.tagClass,
        nameClass: group.nameClass,
        color: group.color,
      },
    ]),
  ),
)

function roleTag(name: string) {
  return ROLE_BY_NAME[name]
}

function byId(id: string) {
  return CHANNELS.find((channel) => channel.id === id) ?? CHANNELS[0]
}

/* Each channel carries its own emoji, so the list reads like the real client's
   coloured channel icons instead of a single grey #. Emoji are already colour
   glyphs, so there is no separate colour to set — a `text-*` class on one is a
   no-op. */
const CHANNEL_EMOJI: Record<string, string> = {
  welcome: '👋',
  announcements: '📢',
  courses: '📚',
  resources: '🗂️',
  promo: '📣',
  introduce: '🙋',
  'claim-roles': '🎭',
  ticket: '🔊',
  'sales-wins': '🏆',
  scripts: '📝',
  'offer-announcement': '💰',
  'sales-general': '💬',
  'sales-roleplays': '🎭',
  'sales-talk': '🗣️',
  general: '🌐',
  'ask-founders': '❓',
  'apply-investing': '📈',
  'post-sales': '📮',
}

function channelEmoji(id: string) {
  return CHANNEL_EMOJI[id] ?? '#'
}

/* Monochrome line icons for the panel chrome — the real client's header is a
   row of thin glyphs, not coloured emoji. Each entry holds the path data drawn
   on a 24px grid at one stroke weight. */
const PANEL_ICONS: Record<string, string[]> = {
  thread: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
  bell: ['M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 0 1-3.4 0'],
  pin: ['M12 17v5', 'M9 10.8V4h6v6.8l3 3.2H6l3-3.2z'],
  users: [
    'M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M9.5 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
    'M22 21v-2a4 4 0 0 0-3-3.9',
    'M16 3.1a4 4 0 0 1 0 7.8',
  ],
  search: ['M11 4a7 7 0 1 0 4.6 12.3L21 21.7l.7-.7-5.4-5.4A7 7 0 0 0 11 4z'],
  gift: [
    'M20 12v9H4v-9',
    'M2 7h20v5H2z',
    'M12 22V7',
    'M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7z',
    'M12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z',
  ],
  smile: [
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    'M8.5 14a4.5 4.5 0 0 0 7 0',
    'M9 9.5h.01',
    'M15 9.5h.01',
  ],
  mic: [
    'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z',
    'M19 11a7 7 0 0 1-14 0',
    'M12 18v3',
  ],
  headphones: [
    'M3 17v-5a9 9 0 0 1 18 0v5',
    'M7 21H6a3 3 0 0 1-3-3v-1h4z',
    'M17 21h1a3 3 0 0 0 3-3v-1h-4z',
  ],
  sliders: ['M4 21v-6M4 11V3M12 21v-9M12 8V3M20 21v-4M20 13V3', 'M2 15h4M10 8h4M18 17h4'],
  compass: [
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
    'M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1 5.1-2.1z',
  ],
}

function PanelIcon({
  name,
  className = 'size-4',
}: {
  name: string
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {(PANEL_ICONS[name] ?? []).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}


export function DiscordPanel() {
  const figure = useRef<HTMLElement>(null)
  const [live, setLive] = useState(false)
  const [activeId, setActiveId] = useState('general')
  const [incoming, setIncoming] = useState<Record<string, Message[]>>({})
  const [typing, setTyping] = useState<LiveLine | null>(null)
  /* Bumped on every arrival — the message count stops changing once the
     history hits its cap, so it can't drive the scroll on its own. */
  const [arrivals, setArrivals] = useState(0)
  const scroller = useRef<HTMLDivElement>(null)
  const channelList = useRef<HTMLDivElement>(null)
  const chipStrip = useRef<HTMLDivElement>(null)

  const active = byId(activeId)
  const seeded = active.messages ?? []
  const messages = [...seeded, ...(incoming[activeId] ?? [])].slice(
    -MAX_MESSAGES,
  )

  /* Messages drop in once the preview is actually on screen. */
  useEffect(() => {
    const element = figure.current
    if (!element) return
    return watchInView(element, () => setLive(true))
  }, [])

  /* The feed: one line at a time per open channel, with a typing beat in
     front of it. Paused while the tab is hidden, and restarted when the
     channel or visibility changes. */
  useEffect(() => {
    if (!live) return
    const script = LIVE_SCRIPTS[activeId]
    if (!script) {
      setTyping(null)
      return
    }

    let step = 0
    let typingTimer = 0
    let sendTimer = 0
    let cancelled = false

    const queueNext = (delay = GAP_MS) => {
      typingTimer = window.setTimeout(startTyping, delay)
    }

    /* Browsers already throttle timers in background tabs, so the loop keeps
       its own state simple and does not special-case visibility. */
    const startTyping = () => {
      if (cancelled) return

      const line = script[step % script.length]
      step += 1
      setTyping(line)

      sendTimer = window.setTimeout(() => {
        setTyping(null)
        setIncoming((previous) => {
          const list = [
            ...(previous[activeId] ?? []),
            { ...line, time: TIME_FORMAT.format(new Date()) },
          ]
          return { ...previous, [activeId]: list.slice(-MAX_INCOMING) }
        })
        setArrivals((value) => value + 1)
        queueNext()
      }, TYPING_MS)
    }

    queueNext(900)

    return () => {
      cancelled = true
      window.clearTimeout(typingTimer)
      window.clearTimeout(sendTimer)
      setTyping(null)
    }
  }, [activeId, live])

  /* Keep the newest message in view — on every arrival and on a channel
     switch. Instant rather than smooth so reduced-motion users and
     background tabs land in the same place. */
  useEffect(() => {
    const element = scroller.current
    if (!element) return
    element.scrollTo({ top: element.scrollHeight, behavior: 'auto' })
  }, [activeId, arrivals])

  /* On load the sidebar starts at the top of its list, on the first group
     header. Following the open channel there used to scroll the list until it
     hit its limit, which left the top edge part-way through a group — a row
     sliced in half and no header above the highlight. Only switches after
     load move the list, and they land on the channel's group header so the
     list never settles mid-group. */
  const listReady = useRef(false)
  useEffect(() => {
    const list = channelList.current
    if (!list) return
    if (!listReady.current) {
      listReady.current = true
      list.scrollTop = 0
      return
    }
    const current = list.querySelector<HTMLButtonElement>(
      'button[aria-pressed="true"]',
    )
    if (!current) return

    const listBox = list.getBoundingClientRect()
    const rowBox = current.getBoundingClientRect()
    if (rowBox.top >= listBox.top - 0.5 && rowBox.bottom <= listBox.bottom + 0.5)
      return

    const head = current
      .closest('[data-group]')
      ?.querySelector<HTMLElement>('[data-group-head]')
    const anchor = head ?? current
    list.scrollTop = Math.max(
      0,
      list.scrollTop +
        anchor.getBoundingClientRect().top -
        list.getBoundingClientRect().top,
    )

    /* If the group sits near the end of a short list the list cannot scroll
       its header to the top; reveal the row at the bottom edge instead. */
    const settled = list.getBoundingClientRect()
    const row = current.getBoundingClientRect()
    if (row.bottom > settled.bottom + 0.5) {
      list.scrollTop += row.bottom - settled.bottom
    }
  }, [activeId])

  /* On phones the chips are one sideways row, so a channel opened from the
     row is scrolled into the middle of it. The first run is skipped: the row
     should open at the top of the list like the sidebar does, not midway. */
  const stripReady = useRef(false)
  useEffect(() => {
    const strip = chipStrip.current
    if (!strip) return
    if (!stripReady.current) {
      stripReady.current = true
      return
    }
    const current = strip.querySelector<HTMLButtonElement>(
      'button[aria-pressed="true"]',
    )
    if (!current) return
    const target =
      current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2
    strip.scrollTo({
      left: Math.max(0, target),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    })
  }, [activeId])

  /* Switching channels replays the message animation (remount via key). */
  const channelClass = (id: string) =>
    `flex w-full items-center gap-1.5 rounded px-1.5 py-[5px] text-left text-[13px] leading-snug transition ${
      id === activeId
        ? 'bg-dc-hover text-dc-text'
        : 'text-dc-muted hover:bg-dc-hover/50 hover:text-dc-text'
    }`

  return (
    <figure
      ref={figure}
      className={`overflow-hidden rounded-card border border-dc-line bg-dc-chat ${
        live ? 'discord-live' : ''
      }`}
    >
      <figcaption className="flex items-center justify-between gap-3 bg-dc-rail px-4 py-1.5">
        <span aria-hidden="true" className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-dc-faint/70" />
          <span className="size-2 rounded-full bg-dc-faint/50" />
          <span className="size-2 rounded-full bg-dc-faint/35" />
        </span>
        <span className="text-[10px] font-semibold tracking-[0.14em] text-dc-faint uppercase">
          Coeso · Discord
        </span>
      </figcaption>
      <p className="sr-only">
        Preview of the Coeso Discord server: server rail, channel list, the open
        channel and its conversation, and the member list.
      </p>

      {/* Phones: the channel list as one sideways-scrolling row of 24px chips.
          Wrapped, it took eight rows on a 320px screen and pushed the
          conversation out of the card; every channel is still here — swipe,
          tab, or let the strip follow the open channel. */}
      <div
        ref={chipStrip}
        className="flex flex-nowrap gap-x-1 overflow-x-auto overscroll-x-contain border-b border-dc-line bg-dc-side px-2.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden"
      >
        {STRIP_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveId(id)}
            aria-pressed={id === activeId}
            className={`inline-flex min-h-6 shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] leading-[1.35] transition ${
              id === activeId
                ? 'bg-dc-raise text-dc-text'
                : 'text-dc-muted'
            }`}
          >
            <span aria-hidden="true">{channelEmoji(id)}</span>
            {byId(id).name}
          </button>
        ))}
      </div>

      {/* 772px is the shortest panel that shows the whole channel list at lg:
          the list needs 651px and its chrome takes 121px. At 660px the list
          stopped at 539px, so its last rows sat below the fold. */}
      <div className="grid md:grid-cols-[240px_1fr] lg:h-[772px] lg:grid-cols-[56px_240px_1fr_240px]">
        {/* Server rail */}
        <div className="hidden min-h-0 flex-col items-center gap-2 bg-dc-rail py-3 lg:flex">
          <span className="relative flex size-10 items-center justify-center rounded-2xl bg-moss font-serif text-[16px] text-cream">
            <span
              aria-hidden="true"
              className="absolute -left-3 h-5 w-1 rounded-full bg-cream"
            />
            C
          </span>
          <span aria-hidden="true" className="h-px w-6 bg-dc-line" />
          {SERVERS.map((server) => (
            <span key={server.initial} className="relative">
              <span
                className={`flex size-10 items-center justify-center rounded-full text-[12px] font-semibold text-white ${server.color}`}
              >
                {server.initial}
              </span>
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -bottom-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-dc-blurple px-1 text-[9px] leading-none font-semibold text-white ring-2 ring-dc-rail"
              >
                {server.unread}
              </span>
            </span>
          ))}
          <span
            aria-hidden="true"
            className="mt-auto flex size-10 items-center justify-center rounded-full bg-dc-side text-[18px] leading-none text-dc-green"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-full bg-dc-side text-dc-muted"
          >
            <PanelIcon name="compass" className="size-[18px]" />
          </span>
        </div>

        {/* Channel sidebar: server card, channel groups, current user */}
        <div className="hidden min-h-0 flex-col bg-dc-side md:flex">
          <div className="relative h-11 shrink-0 overflow-hidden bg-gradient-to-r from-moss via-moss to-deep">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-gold to-teal"
            />
            <span className="absolute inset-x-2.5 bottom-1.5 flex items-center justify-between">
              <span className="text-[13px] font-semibold text-cream">Coeso</span>
              <span aria-hidden="true" className="text-[11px] text-cream/70">
                ⌄
              </span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 border-b border-dc-line px-3 py-1.5 text-[11px] text-dc-muted">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-dc-green" />
            3,000+ members
          </div>

          <div ref={channelList} className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-1">
            {GROUPS.map((group) => (
              <div key={group.group} data-group className="mb-1.5">
                <div
                  data-group-head
                  className="flex items-center gap-1 px-1 pt-1.5 pb-0.5 text-[10px] font-semibold text-dc-faint uppercase"
                >
                  <span aria-hidden="true" className="text-[9px]">
                    ⌄
                  </span>
                  {group.group}
                </div>
                <ul>
                  {group.ids.map((id) => {
                    const channel = byId(id)
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => setActiveId(id)}
                          aria-pressed={id === activeId}
                          className={channelClass(id)}
                        >
                          <span
                            aria-hidden="true"
                            className="w-4 shrink-0 text-center text-[15px] leading-none"
                          >
                            {channelEmoji(id)}
                          </span>
                          <span className="truncate">{channel.name}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center gap-2 bg-dc-rail/60 px-2 py-1.5">
            <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-moss text-[10px] font-semibold text-cream">
              AR
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-dc-green ring-2 ring-dc-side"
              />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="flex min-w-0 items-center gap-1">
                <span className="truncate text-[12px] font-semibold text-dc-text">
                  Aaryaman
                </span>
                <span className="shrink-0 rounded bg-gold px-1 py-px text-[8px] font-bold tracking-wide text-forest uppercase">
                  Owner
                </span>
              </span>
              <span className="block text-[10px] text-dc-muted">Online</span>
            </span>
            <span
              aria-hidden="true"
              className="flex shrink-0 gap-1 text-[11px] text-dc-faint"
            >
              <PanelIcon name="mic" className="size-[13px]" />
              <PanelIcon name="headphones" className="size-[13px]" />
              <PanelIcon name="sliders" className="size-[13px]" />
            </span>
          </div>
        </div>

        {/* Chat */}
        {/* One chat height at every size: arrivals and the typing row live
            inside it, so the card never changes height while the feed runs. */}
        <div className="flex h-[300px] min-h-0 min-w-0 flex-col bg-dc-chat sm:h-[360px] lg:h-auto">
          <div className="flex items-center gap-3 border-b border-dc-line px-3 py-2 sm:px-4">
            <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[15px] font-semibold text-dc-text">
              <span aria-hidden="true" className="text-[18px] leading-none">
                {channelEmoji(active.id)}
              </span>
              <span className="truncate">{active.name}</span>
            </span>
            <span
              aria-hidden="true"
              className="hidden shrink-0 items-center gap-3 text-[13px] text-dc-faint sm:flex"
            >
              <span className="flex items-center gap-3">
                <PanelIcon name="thread" className="size-[15px]" />
                <PanelIcon name="bell" className="size-[15px]" />
                <PanelIcon name="pin" className="size-[15px]" />
                <PanelIcon name="users" className="size-[15px]" />
              </span>
              <span className="flex items-center gap-1.5 rounded bg-dc-rail px-2 py-1 text-[11px] text-dc-muted">
                Search Coeso
                <PanelIcon name="search" className="size-[13px]" />
              </span>
            </span>
          </div>

          <p className="border-b border-dc-line px-3 py-1.5 text-[11px] leading-snug text-dc-muted sm:px-4">
            {active.topic}
          </p>

          <div
            key={activeId}
            ref={scroller}
            className="flex flex-1 flex-col gap-2 overflow-y-auto px-3 py-3 sm:px-4"
          >
            {/* Short channels open on Discord's own channel-start card, the
                way a real channel does, instead of a blank column. */}
            {seeded.length < 5 && (
              <div className="hidden flex-1 items-center justify-center border-b border-dc-line pb-3 md:flex">
                <div className="flex w-full max-w-[300px] flex-col items-center gap-2 rounded-lg border border-dc-line bg-dc-side px-6 py-6 text-center">
                  <span
                    aria-hidden="true"
                    className="flex size-12 items-center justify-center rounded-full bg-dc-rail text-[20px] leading-none"
                  >
                    {channelEmoji(active.id)}
                  </span>
                  <div className="mt-1 text-[16px] font-semibold text-dc-text">
                    {active.name}
                  </div>
                  <p className="text-[12px] leading-relaxed text-dc-muted">
                    {messages.length === 0 ? (
                      <>
                        Nothing posted here yet — the conversation is in{' '}
                        <button
                          type="button"
                          onClick={() => setActiveId('general')}
                          className="font-medium text-dc-link underline underline-offset-2"
                        >
                          #general
                        </button>
                        .
                      </>
                    ) : (
                      <>This is the start of the #{active.name} channel.</>
                    )}
                  </p>
                  <a
                    href={DISCORD}
                    target="_blank"
                    rel="noopener"
                    {...trackAttrs(
                      EVENTS.discordJoin,
                      `discord-panel-${active.id}`,
                    )}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-dc-line px-3 py-1.5 text-[12px] font-medium text-dc-link transition hover:border-dc-faint hover:text-dc-text"
                  >
                    Open the real Discord
                    <ArrowIcon size={12} />
                  </a>
                </div>
              </div>
            )}

            {messages.map((message, index) => {
              const role = roleTag(message.name)
              return (
                <div
                  key={`${message.name}-${message.time}-${index}`}
                  /* Phones show the last two messages, so the panel stays well
                     under a screen tall above the fold. The first message takes
                     the column's slack, so a conversation that ends above the
                     composer sits on it instead of leaving a gap under the end. */
                  className={`msg -mx-1.5 flex gap-2.5 rounded px-1.5 py-0.5 hover:bg-dc-hover/40 ${
                    index === 0 ? 'mt-auto' : ''
                  } ${index < messages.length - 2 ? 'hidden sm:flex' : ''}`}
                  style={{ animationDelay: `${index * 90}ms` }}
                >
                  <span
                    className={`relative mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      role ? `text-white ${role.color}` : 'bg-dc-side text-dc-muted'
                    }`}
                  >
                    {message.initials}
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-dc-green ring-2 ring-dc-chat"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[14px] font-semibold ${
                          role ? role.nameClass : 'text-dc-text'
                        }`}
                      >
                        {message.name}
                      </span>
                      {role && (
                        <span
                          className={`shrink-0 rounded px-1 py-px text-[8px] font-bold tracking-wide uppercase ${role.tagClass}`}
                        >
                          {role.tag}
                        </span>
                      )}
                      <span className="text-[11px] text-dc-faint">
                        {message.time}
                      </span>
                    </div>
                    <p className="text-[13.5px] leading-[1.375] text-dc-body">
                      {message.body}
                    </p>
                  </div>
                </div>
              )
            })}

            {messages.length === 0 && (
              <div className="flex flex-wrap items-center gap-x-1.5 text-[12px] leading-snug text-dc-muted md:hidden">
                Nothing posted in #{active.name} yet — the conversation is in
                #general.
                <button
                  type="button"
                  onClick={() => setActiveId('general')}
                  className="inline-flex items-center gap-1.5 font-medium text-dc-link underline underline-offset-2"
                >
                  Open #general
                  <ArrowIcon size={12} />
                </button>
              </div>
            )}

          </div>

          {/* The typing row gets its own fixed slot instead of sitting in the
              message flow: it clears and reappears every few seconds, and an
              in-flow row grew the panel ~28px each cycle. */}
          <div className="flex h-[22px] shrink-0 items-center px-3 text-[12px] text-dc-muted sm:px-4">
            {typing && (
              <div className="flex items-center gap-1.5 pl-11">
                {typing.name.split(' ')[0]} is typing
                <span aria-hidden="true" className="flex items-center gap-0.5">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="typing-dot size-1 rounded-full bg-dc-muted"
                      style={{ animationDelay: `${dot * 160}ms` }}
                    />
                  ))}
                </span>
              </div>
            )}
          </div>

          <div className="border-t border-dc-line px-3 py-2.5 sm:px-4">
            <div className="flex items-center gap-2 rounded-lg bg-dc-hover px-3 py-2 text-[13px] text-dc-faint">
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded-full bg-dc-faint/25 leading-none text-dc-muted"
              >
                +
              </span>
              <span className="flex-1 truncate">Message # {active.name}</span>
              <span
                aria-hidden="true"
                className="hidden shrink-0 gap-2 text-[13px] sm:flex"
              >
                <PanelIcon name="gift" className="size-[15px]" />
                <PanelIcon name="smile" className="size-[15px]" />
              </span>
            </div>
          </div>
        </div>

        {/* Members, grouped the way the real member list groups them */}
        <aside className="hidden min-h-0 overflow-y-auto border-l border-dc-line bg-dc-side p-2 lg:block">
          <div className="px-1 pb-1 text-[10px] font-semibold text-dc-faint uppercase">
            Activity — 10
          </div>
          {MEMBER_GROUPS.map((group) => (
            <div key={group.label} className="mb-3 last:mb-0">
              <div className="flex items-center gap-1.5 px-1 pb-1 text-[10px] font-semibold text-dc-faint uppercase">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${group.color}`}
                />
                {group.label} — {group.count}
              </div>
              <ul className="space-y-px">
                {group.members.map((member) => (
                  <li
                    key={member.name}
                    className="flex items-start gap-2 rounded px-1 py-1 transition hover:bg-dc-hover/60"
                  >
                    <span
                      className={`relative mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white ${group.color}`}
                    >
                      {member.initials}
                      <span
                        aria-hidden="true"
                        className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-dc-green ring-2 ring-dc-side"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-1">
                        <span
                          className={`truncate text-[13px] font-semibold ${group.nameClass}`}
                        >
                          {member.name}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1 py-px text-[8px] font-bold tracking-wide uppercase ${group.tagClass}`}
                        >
                          {group.tag}
                        </span>
                      </div>
                      {member.note && (
                        <div className="truncate text-[10px] leading-tight text-dc-muted">
                          {member.note}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {'more' in group && group.more ? (
                <div className="px-1 pt-1 text-[11px] text-dc-faint">
                  +{group.more} more
                </div>
              ) : null}
            </div>
          ))}
        </aside>
      </div>
    </figure>
  )
}

