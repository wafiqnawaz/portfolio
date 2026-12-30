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
  subtitle: 'AN UNFINISHED PROFILE',
} as const

export const HOME_COPY = {
  headlineLine1: 'THE SITUATION',
  headlineLine2: 'ESCALATED.',
  supporting: 'It started with a computer. Now there’s a portfolio.',
  identity: 'Cybersecurity student · Full-stack intern · Unsupervised curiosity.',
  ctaLabel: 'LOOK CLOSER',
  ctaAriaLabel: 'Look closer — continue to About Wafiq',
} as const

export const SUBJECT = {
  name: 'WAFIQ',
  role: 'CYBERSECURITY STUDENT',
  leadLine1: 'APPARENTLY,',
  leadLine2: 'THIS IS ME.',
  intro:
    'I have an unfortunate tendency to turn simple questions into unnecessarily complicated projects. Currently pursuing a degree in cybersecurity, supposedly with a plan.',
  base: 'Bengaluru, India',
  regionCoords: '79°E / 22°N',
  desktopHint: 'For the full interactive experience, open on a laptop or desktop.',
  portraitLabel: 'PORTRAIT PENDING',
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
    label: 'Currently',
    value: 'Full-stack intern at NayakLabs, contributing to the frontend of most of its products.',
  },
] as const

export const FEATURED_WORK = {
  headlineLine1: 'IT WAS SUPPOSED',
  headlineLine2: 'TO BE SIMPLE.',
  title: 'REMI / RETAILMIND',
  type: 'PROJECT',
  status: 'EXPERIMENT',
  overview:
    'ReMi started with a fairly reasonable question: can small retailers make sense of their own data? Naturally, machine learning got involved.',
  technical: 'Demand forecasting, product clustering and a conversational AI advisor.',
  question: 'Can sophisticated analytics feel simple enough for a small business?',
  link: {
    label: 'INSPECT THE EVIDENCE',
    ariaLabel: 'Inspect the evidence — REMI / RetailMind repository on GitHub',
    url: 'https://github.com/wafiqnawaz/retailmind',
  },
  demoLink: {
    label: 'VIEW LIVE DEMO',
    ariaLabel: 'View live demo — REMI / RetailMind public no-signup demo',
    url: 'https://retailmind-six.vercel.app/',
  },
} as const

export const CONTACT_COPY = {
  headlineLine1: 'FURTHER INVESTIGATION',
  headlineLine2: 'IS WELCOME.',
  supporting:
    'For interesting projects, questionable ideas and reasonably professional conversations.',
  cardFrontLine1: 'Building for the web.',
  cardFrontLine2: 'Studying cybersecurity.',
  cardBackStatus: 'CASE STATUS: UNRESOLVED.',
  cardBackNote: 'Lore accurate. Canonically unnecessary.',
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
