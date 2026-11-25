/* The home page FAQ. It lives here rather than inside the route so the answers
   a visitor reads and the FAQPage structured data come from one array — the
   markup can never drift from the copy. */

import { eventHasPassed } from './event'

export type FaqEntry = { q: string; a: string }

/* Every answer is written from what the site already states — the free
   Discord, the $29/month membership, the three core areas, the Offers Board
   and the Roster — so nothing here promises more than the product does. */
export function faqEntries(): FaqEntry[] {
  const passed = eventHasPassed()

  return [
  {
    q: 'What is Coeso?',
    a: 'Coeso is a community of 3,000+ agency owners, freelancers and businesses built around closing deals, running promotions and making partnerships that move. Everyone meets inside Discord.',
  },
  {
    q: 'Who is it for?',
    a: 'Agency owners, freelancers and businesses, plus the setters, closers and sales reps who work with them. If you sell client work, run a team, or hire for it, the rooms are built for you.',
  },
  {
    q: 'Is it free to join?',
    a: 'Yes. The Discord is free to join. Membership is $29/month and adds the paid Coeso Stage events on top of the free rooms — billed monthly through Whop, cancel anytime.',
  },
  {
    q: 'Do I need an agency to join?',
    a: 'No. Freelancers, solo operators and reps are members too. Coeso is built around the work agencies do — sales, advertising and partnerships — not around the size of your company.',
  },
  {
    q: 'How do I get started?',
    a: 'Join the Discord, introduce yourself in #introduce · yourself, and claim your roles in #claim · roles to unlock the rooms. From there, post in the rooms, and open #ticket when you want the paid Stage events.',
  },
  {
    q: 'What happens at Coeso Stage?',
    a: `Live speaker events inside the Discord: career and recruiting talks, growth sessions, and live Q&A with people doing the work right now. The first paid event ${
      passed ? 'ran' : 'runs'
    } 18:00–20:30 with rooms reserved for ticket holders, and the $29/month membership ${
      passed ? 'included' : 'includes'
    } it.`,
  },
  {
    q: 'How does advertising work?',
    a: 'Businesses get featured posts and campaigns pushed straight to the community — a single feature, a multi-post campaign, or an ongoing monthly partnership. Requests go through #promo · partnerships in the Discord.',
  },
  {
    q: 'What is the Coeso Offers Board?',
    a: 'A private job board for Coeso sales reps. Setters and closers find open offers, apply, and get placed with the businesses posting them. It is live, and linked from the products section above.',
  },
  {
    q: 'What is The Roster by Coeso?',
    a: 'The workspace Coeso runs on: a bench of reps, client offers, placements, reports and payouts in one place, with roles for owners, managers and reps. It is in beta with a free plan, no card needed to start.',
  },
  {
    q: 'What else is Coeso building?',
    a: 'Coeso Private Community is reserved and still in build — the first look lands inside the Discord, ahead of any public release. Stage recaps and session notes are also added to the Stage archive after each event.',
  },
  ]
}
