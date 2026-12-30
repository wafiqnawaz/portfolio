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

export const SUBJECT = {
  name: 'WAFIQ',
  role: 'CYBERSECURITY STUDENT',
  leadLine1: 'Curiosity is a terrible habit.',
  leadLine2: 'Fortunately, it’s useful.',
  intro:
    'I study cybersecurity, build for the web, and spend a little too much time figuring out how things work.',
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
  title: 'REMI / RETAILMIND',
  type: 'PROJECT',
  status: 'EXPERIMENT',
  overview:
    'RetailMind explores demand forecasting, product clustering and a conversational assistant for retailers using AI.',
  question: 'How can smaller retailers make better decisions with their own data?',
  link: {
    label: 'GITHUB REPOSITORY',
    url: 'https://github.com/wafiqnawaz/retailmind',
  },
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
