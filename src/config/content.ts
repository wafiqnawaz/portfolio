/**
 * Shared typed content manifest for both DesktopExperience and MobilePortfolio.
 * Only verified facts and URLs are published.
 */

export const DESKTOP_EXPERIENCE_QUERY = '(min-width: 1024px) and (hover: hover) and (pointer: fine)'

export interface FactEntry {
  readonly id: string
  readonly label: string
  readonly value: string
  readonly detail?: string
}

export interface ContactEntry {
  readonly id: string
  readonly label: string
  readonly value: string
  readonly status: 'verified' | 'pending'
  readonly href?: string
}

export const SITE_IDENTITY = {
  name: 'WAFIQ',
  fullName: 'WAFIQ NAWAZ',
  subtitle: 'COMPUTER SCIENCE & CYBERSECURITY',
} as const

export const HOME_COPY = {
  headlineLine1: 'WAFIQ',
  headlineLine2: 'NAWAZ',
  supporting: 'I study cybersecurity, build software and explore how systems work.',
  identity:
    'A portfolio of software engineering projects, cybersecurity studies and technical experiments.',
  ctaLabel: 'LOOK CLOSER',
  ctaAriaLabel: 'Look closer — continue to About Wafiq Nawaz',
} as const

export const SUBJECT = {
  name: 'WAFIQ',
  role: 'COMPUTER SCIENCE & CYBERSECURITY',
  leadLine1: 'APPARENTLY,',
  leadLine2: 'THIS IS ME.',
  intro:
    'I have an unfortunate tendency to turn simple questions into full-stack projects. Currently studying Computer Science & Cybersecurity, building software and testing how systems behave.',
  base: 'Bengaluru, India',
  regionCoords: '79°E / 22°N',
  desktopHint: 'For the full interactive experience, open on a laptop or desktop.',
  portraitLabel: 'PORTRAIT',
  portraitSublabel: 'WAIST-UP, FRONT-FACING',
  nayaklabsNote: 'Contributing to frontend development across most of NayakLabs’ products.',
} as const

export const FACTS: readonly FactEntry[] = [
  {
    id: 'education',
    label: 'Education',
    value: 'BTech CSE (Cybersecurity), S-VYASA, Bengaluru',
  },
  {
    id: 'base',
    label: 'From',
    value: 'Ballari, Karnataka',
  },
  {
    id: 'experience',
    label: 'Experience',
    value: 'Full-stack intern at NayakLabs, contributing to the frontend of most of its products.',
  },
] as const

export const FEATURED_WORK = {
  headlineLine1: 'REMI /',
  headlineLine2: 'RETAILMIND.',
  title: 'REMI / RETAILMIND',
  type: 'FULL-STACK',
  status: 'LIVE DEMO',
  overview:
    'Small retailers often have sales logs but no clear way to spot demand shifts, margin leaks, or slow stock. ReMi turns a store’s ledger into an interactive analytics terminal with zero signup required.',
  technical:
    'Sales overview, Holt-Winters demand forecasting, K-Means product segmentation & pricing simulator.',
  question: 'Can statistical retail analytics stay readable for a small store?',
  link: {
    label: 'SOURCE CODE',
    ariaLabel: 'Source code — REMI / RetailMind repository on GitHub',
    url: 'https://github.com/wafiqnawaz/retailmind',
  },
  demoLink: {
    label: 'LIVE DEMO',
    ariaLabel: 'Live demo — REMI / RetailMind public no-signup demo',
    url: 'https://retailmind-six.vercel.app/',
  },
} as const

export const CONTACT_COPY = {
  headlineLine1: 'FURTHER INVESTIGATION',
  headlineLine2: 'IS WELCOME.',
  supporting:
    'For interesting projects, engineering roles and reasonably professional conversations.',
  cardFrontLine1: 'Building for the web.',
  cardFrontLine2: 'Studying cybersecurity.',
  cardBackStatus: 'OPEN TO COLLABORATION.',
  cardBackNote: 'BTech CSE (Cybersecurity) · Bengaluru, India',
} as const

export const CONTACTS: readonly ContactEntry[] = [
  {
    id: 'outlook',
    label: 'Email',
    value: 'wafiqnawaz@outlook.com',
    href: 'mailto:wafiqnawaz@outlook.com',
    status: 'verified',
  },
  {
    id: 'github',
    label: 'GitHub',
    value: 'github.com/wafiqnawaz',
    href: 'https://github.com/wafiqnawaz',
    status: 'verified',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    value: 'wafiqnawaz',
    href: 'https://www.linkedin.com/in/wafiqnawaz/',
    status: 'verified',
  },
]
