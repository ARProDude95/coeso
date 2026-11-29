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

type Message = {
  initials: string
  name: string
  time: string
  body: string
  /* A reply shows the line it answers above the message, the way the real
     client folds a quoted message in. */
  reply?: { name: string; body: string }
}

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
        reply: { name: 'Jason', body: 'What vertical is it in?' },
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
type Member = {
  initials: string
  name: string
  note?: string
  /* Two people in the list sit in a stage, so their row carries the client's
     purple highlight. */
  highlight?: boolean
}
type MemberGroup = {
  label: string
  count: number
  color: string
  nameClass: string
  tag: string
  tagClass: string
  /* Small glyph that sits inside the role pill and on the avatar badge. */
  icon: string
  members: Member[]
  more?: number
}

const MEMBER_GROUPS: MemberGroup[] = [
  {
    label: 'Owner',
    count: 1,
    color: 'bg-dc-tag-green',
    nameClass: 'text-dc-role-green',
    tag: 'OWNER',
    tagClass: 'bg-dc-tag-green text-white',
    icon: '♛',
    members: [{ initials: 'AR', name: 'Aaryaman', note: 'Founder · Coeso' }],
  },
  {
    label: 'Partner',
    count: 7,
    color: 'bg-dc-tag-purple',
    nameClass: 'text-dc-role-purple',
    tag: 'PARTNER',
    tagClass: 'bg-dc-tag-purple text-white',
    icon: '◆',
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
    color: 'bg-dc-tag-pink',
    nameClass: 'text-dc-role-pink',
    tag: 'ELITE',
    tagClass: 'bg-dc-tag-pink text-white',
    icon: '✦',
    members: [
      {
        initials: 'CV',
        name: 'Cyrus Vakil',
        note: 'Closers on call',
        highlight: true,
      },
      { initials: 'J', name: 'Jason' },
      { initials: 'K', name: 'Kian', note: 'Booked two calls' },
      { initials: 'T', name: 'Tobi', highlight: true },
      { initials: 'E', name: 'Elena' },
    ],
  },
  {
    label: 'Sales (HTS)',
    count: 203,
    color: 'bg-dc-tag-blue',
    nameClass: 'text-dc-role-blue',
    tag: 'SALES',
    tagClass: 'bg-dc-tag-blue text-white',
    icon: '▲',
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
  icon: string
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
        icon: group.icon,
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
  home: ['M3 11.5 12 3l9 8.5', 'M5 10v10h14V10'],
  invite: [
    'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M8.5 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
    'M19 8v6M16 11h6',
  ],
  calendar: ['M4 5h16v16H4z', 'M8 2v4M16 2v4M4 10h16'],
  stage: [
    'M3 11v2a1 1 0 0 0 1 1h2l4 4V6L6 10H4a1 1 0 0 0-1 1z',
    'M14 8a5 5 0 0 1 0 8',
    'M17 5a9 9 0 0 1 0 14',
  ],
  gear: [
    'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    'M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  ],
  micOff: [
    'M3 3l18 18',
    'M9 9v3a3 3 0 0 0 4.6 2.6',
    'M15 12V5a3 3 0 0 0-5.9-.7',
    'M19 11a7 7 0 0 1-10.8 5.9',
    'M12 18v3',
  ],
  image: ['M4 5h16v14H4z', 'M4 16l5-5 4 4 2-2 5 5', 'M15 9h.01'],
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
     header. Following the open channel used to scroll the list until it hit
     its limit, which left the top edge part-way through a group — a row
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
    `flex w-full items-center gap-1.5 rounded px-1.5 py-[3px] text-left text-[13px] leading-snug transition ${
      id === activeId
        ? 'bg-dc-raise text-dc-text'
        : 'text-dc-muted hover:bg-dc-hover/60 hover:text-dc-text'
    }`

  return (
    <figure
      ref={figure}
      className={`relative overflow-hidden rounded-card border border-dc-line bg-dc-chat ${
        live ? 'discord-live' : ''
      }`}
    >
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
              id === activeId ? 'bg-dc-raise text-dc-text' : 'text-dc-muted'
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
      <div className="grid md:grid-cols-[216px_1fr] lg:h-[772px] lg:grid-cols-[48px_216px_1fr_216px]">
        {/* Server rail — home, the Coeso server, then the neighbours. */}
        <div className="hidden min-h-0 flex-col items-center gap-1.5 bg-dc-rail py-2 lg:flex">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-xl bg-dc-side text-dc-muted"
          >
            <PanelIcon name="home" className="size-4" />
          </span>
          <span aria-hidden="true" className="my-0.5 h-px w-6 bg-dc-line" />
          <span className="relative">
            <span
              aria-hidden="true"
              className="absolute top-1/2 -left-2 h-6 w-1 -translate-y-1/2 rounded-full bg-cream"
            />
            <span className="flex size-9 items-center justify-center rounded-full bg-dc-green font-serif text-[17px] text-white ring-2 ring-cream/90">
              C
            </span>
          </span>
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-full bg-dc-side text-[18px] leading-none text-dc-green"
          >
            +
          </span>
          {SERVERS.map((server) => (
            <span key={server.initial} className="relative">
              <span
                className={`flex size-9 items-center justify-center rounded-full text-[12px] font-semibold text-white ${server.color}`}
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
            className="mt-auto flex size-9 items-center justify-center rounded-full bg-dc-side text-dc-green"
          >
            <PanelIcon name="compass" className="size-[18px]" />
          </span>
        </div>

        {/* Channel sidebar: banner, boost goal, server rows, channel groups,
            current user. */}
        <div className="hidden min-h-0 flex-col bg-dc-side md:flex">
          <div className="relative h-[76px] shrink-0 overflow-hidden bg-gradient-to-br from-moss via-deep to-forest">
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center pt-3 font-serif text-[34px] leading-none text-cream/80"
            >
              C
            </span>
            <div className="absolute inset-x-2.5 top-2 flex items-center justify-between">
              <span className="flex items-center gap-1 text-[14px] font-semibold text-cream">
                Coeso
                <span aria-hidden="true" className="text-[9px] opacity-70">
                  ▾
                </span>
              </span>
              <PanelIcon name="invite" className="size-3.5 text-cream/70" />
            </div>
          </div>

          <div className="mx-3 mt-2 flex h-[22px] overflow-hidden rounded">
            <span className="flex w-1/2 items-center bg-gradient-to-r from-dc-boost to-dc-boost/85 px-1.5 text-[10px] font-bold whitespace-nowrap text-white">
              Community Goal
            </span>
            <span className="flex min-w-0 flex-1 items-center justify-between gap-0.5 bg-dc-boost-deep px-1.5 text-[9px] font-semibold whitespace-nowrap text-white">
              <span className="truncate">3,000+ members</span>
              <span aria-hidden="true">›</span>
            </span>
          </div>

          <div className="mt-2.5 space-y-0.5 px-2">
            <span className="flex items-center gap-2 rounded px-1.5 py-1 text-[13px] text-dc-body">
              <PanelIcon name="calendar" className="size-[15px]" />
              Events
            </span>
            <span className="flex items-center gap-2 rounded px-1.5 py-1 text-[13px] text-dc-body">
              <PanelIcon name="users" className="size-[15px]" />
              Members
            </span>
          </div>

          <div className="mt-2.5 px-2">
            <div className="flex items-center justify-between px-1 pb-0.5 text-[10px] font-bold tracking-wide text-dc-faint uppercase">
              <span className="flex items-center gap-0.5">
                Server stats
                <span aria-hidden="true" className="text-[8px]">
                  ▾
                </span>
              </span>
              <span aria-hidden="true" className="text-[13px] font-normal">
                +
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-1 text-[13px] text-dc-body">
              <PanelIcon name="stage" className="size-4" />
              Members: 3,000+
            </div>
          </div>

          <div
            ref={channelList}
            className="dc-scroll mt-2 min-h-0 flex-1 overflow-y-auto px-2 pb-1"
          >
            {GROUPS.map((group) => (
              <div key={group.group} data-group className="mb-0.5">
                <div
                  data-group-head
                  className="flex items-center justify-between px-1 pt-2 pb-0.5 text-[10px] font-bold tracking-wide text-dc-faint uppercase"
                >
                  <span className="flex items-center gap-0.5">
                    {group.group}
                    <span aria-hidden="true" className="text-[8px]">
                      ▾
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-[13px] font-normal">
                    +
                  </span>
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
                            className="w-3 shrink-0 text-center text-[13px] text-dc-faint"
                          >
                            #
                          </span>
                          <span
                            aria-hidden="true"
                            className="shrink-0 text-[13px] leading-none"
                          >
                            {channelEmoji(id)}
                          </span>
                          <span
                            aria-hidden="true"
                            className="shrink-0 text-[10px] text-dc-faint/70"
                          >
                            ·
                          </span>
                          <span className="truncate">{channel.name}</span>
                          {id === 'ticket' && (
                            <PanelIcon
                              name="gear"
                              className="ml-auto size-3 shrink-0 text-dc-faint"
                            />
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="m-2 mt-0 flex items-center gap-2 rounded bg-dc-rail px-2 py-1.5">
            <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-dc-tag-green text-[10px] font-semibold text-white">
              AR
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -bottom-0.5 flex size-3 items-center justify-center rounded-full bg-dc-rail text-[7px] text-dc-role-purple ring-2 ring-dc-rail"
              >
                ♛
              </span>
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[12px] font-semibold text-dc-text">
                Aaryaman
              </span>
              <span className="block truncate text-[9.5px] text-dc-muted">
                OWNER · Coeso
              </span>
            </span>
            <span
              aria-hidden="true"
              className="flex shrink-0 items-center gap-1.5 text-dc-faint"
            >
              <PanelIcon name="micOff" className="size-[14px] text-dc-danger" />
              <PanelIcon name="headphones" className="size-[14px]" />
              <PanelIcon name="gear" className="size-[14px]" />
            </span>
          </div>
        </div>

        {/* Chat */}
        {/* One chat height at every size: arrivals and the typing row live
            inside it, so the card never changes height while the feed runs. */}
        <div className="flex h-[300px] min-h-0 min-w-0 flex-col bg-dc-chat sm:h-[360px] lg:h-auto">
          <div className="flex h-12 shrink-0 items-center gap-1.5 border-b border-dc-line/70 px-4">
            <span
              aria-hidden="true"
              className="text-[20px] leading-none font-medium text-dc-faint"
            >
              #
            </span>
            <span className="truncate text-[15.5px] font-semibold text-dc-text">
              {active.name}
            </span>
            <span
              aria-hidden="true"
              className="ml-auto hidden shrink-0 items-center gap-3 text-[15px] text-dc-faint sm:flex"
            >
              <PanelIcon name="thread" className="size-[16px]" />
              <PanelIcon name="pin" className="size-[16px]" />
              <PanelIcon name="bell" className="size-[16px]" />
              <PanelIcon name="users" className="size-[16px]" />
              <span className="flex items-center gap-1.5 rounded bg-dc-rail px-2 py-1 text-[11px] text-dc-muted">
                Search Coeso
                <PanelIcon name="search" className="size-[13px]" />
              </span>
            </span>
          </div>

          <div
            key={activeId}
            ref={scroller}
            className="dc-scroll flex flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-3"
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
                    {active.topic}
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
                  className={`msg -mx-2 flex gap-2.5 rounded px-2 py-0.5 hover:bg-dc-hover/40 ${
                    index === 0 ? 'mt-auto' : ''
                  } ${index < messages.length - 2 ? 'hidden sm:flex' : ''}`}
                  style={{ animationDelay: `${index * 90}ms` }}
                >
                  <span
                    className={`relative mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white ${
                      role ? role.color : 'bg-dc-side'
                    }`}
                  >
                    {message.initials}
                    <span
                      aria-hidden="true"
                      className={`absolute -right-0.5 -bottom-0.5 flex size-[15px] items-center justify-center rounded-full text-[8px] leading-none ring-[3px] ring-dc-chat ${
                        role ? role.tagClass : 'bg-dc-muted'
                      }`}
                    >
                      {role ? role.icon : ''}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[15px] font-semibold ${
                          role ? role.nameClass : 'text-dc-text'
                        }`}
                      >
                        {message.name}
                      </span>
                      {role && (
                        <span
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded-[3px] px-1 py-px text-[8px] font-bold tracking-wide uppercase ${role.tagClass}`}
                        >
                          <span aria-hidden="true">{role.icon}</span>
                          {role.tag}
                        </span>
                      )}
                      <span className="text-[11px] text-dc-faint">
                        {message.time}
                      </span>
                    </div>
                    {message.reply && (
                      <div className="mt-0.5 flex min-w-0 items-center gap-1 text-[11.5px] leading-none text-dc-faint">
                        <span aria-hidden="true">↪</span>
                        <span className="shrink-0 font-medium text-dc-muted">
                          @{message.reply.name}
                        </span>
                        <span className="truncate">{message.reply.body}</span>
                      </div>
                    )}
                    <p className="text-[14px] leading-[1.4] text-dc-body">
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
          <div className="flex h-[20px] shrink-0 items-center px-4 text-[12px] text-dc-muted">
            {typing && (
              <div className="flex items-center gap-1.5 pl-12">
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

          <div className="px-4 pb-3">
            <div className="flex items-center gap-2 rounded-lg bg-dc-hover px-3 py-2.5 text-[13px] text-dc-faint">
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded-full bg-dc-faint/25 leading-none text-dc-muted"
              >
                +
              </span>
              <span className="flex-1 truncate">Message # {active.name}</span>
              <span
                aria-hidden="true"
                className="hidden shrink-0 gap-2.5 text-[14px] sm:flex"
              >
                <PanelIcon name="gift" className="size-[16px]" />
                <PanelIcon name="image" className="size-[16px]" />
                <PanelIcon name="smile" className="size-[16px]" />
              </span>
            </div>
          </div>
        </div>

        {/* Members, grouped the way the real member list groups them. */}
        <aside className="dc-scroll hidden min-h-0 overflow-y-auto border-l border-dc-line bg-dc-side px-2 py-2 lg:block">
          <div className="px-1 pb-1 text-[10px] font-semibold text-dc-faint uppercase">
            Activity · 10
          </div>
          {MEMBER_GROUPS.map((group) => (
            <div key={group.label} className="mt-3 first:mt-1">
              <div className="px-1 pb-1 text-[10px] font-semibold text-dc-faint uppercase">
                {group.label} · {group.count}
              </div>
              <ul className="space-y-px">
                {group.members.map((member) => (
                  <li
                    key={member.name}
                    className={`flex items-start gap-2 rounded px-1 py-1 transition ${
                      member.highlight
                        ? 'bg-dc-highlight'
                        : 'hover:bg-dc-hover/60'
                    }`}
                  >
                    <span
                      className={`relative mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white ${group.color}`}
                    >
                      {member.initials}
                      <span
                        aria-hidden="true"
                        className={`absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2 ${
                          member.highlight
                            ? 'bg-dc-green ring-dc-highlight'
                            : 'bg-dc-green ring-dc-side'
                        }`}
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-1">
                        <span
                          className={`truncate text-[13.5px] font-semibold ${
                            member.highlight ? 'text-white' : group.nameClass
                          }`}
                        >
                          {member.name}
                        </span>
                        <span
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded-[3px] px-1 py-px text-[8px] font-bold tracking-wide uppercase ${group.tagClass}`}
                        >
                          <span aria-hidden="true">{group.icon}</span>
                          {group.tag}
                        </span>
                      </div>
                      {member.note && (
                        <div className="flex min-w-0 gap-1 text-[10.5px] leading-tight text-dc-muted">
                          <span aria-hidden="true" className="shrink-0">
                            ↳
                          </span>
                          <span className="truncate">{member.note}</span>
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
