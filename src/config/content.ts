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

export interface ArchiveFileEntry {
  readonly id: 'remi' | 'linux-systems' | 'nayaklabs' | 'future'
  readonly index: string
  readonly code: string
  readonly title: string
  readonly shortTab: string
  readonly type: string
  readonly status: string
  readonly overview: string
  readonly question?: string
  readonly placeholderLabel: string
  readonly isPlaceholder?: boolean
  readonly link?: {
    readonly label: string
    readonly url: string
  }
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

export const ARCHIVE_FILES: readonly ArchiveFileEntry[] = [
  {
    id: 'remi',
    index: '01',
    code: 'FILE 01',
    title: 'REMI / RETAILMIND',
    shortTab: '01 · REMI',
    type: 'PROJECT',
    status: 'EXPERIMENT',
    overview:
      'RetailMind explores demand forecasting, product clustering and a conversational assistant for retailers using AI.',
    question: 'How can smaller retailers make better decisions with their own data?',
    placeholderLabel: 'RETAILMIND // APPLICATION SCREENSHOT PENDING',
    link: {
      label: 'GITHUB REPOSITORY',
      url: 'https://github.com/wafiqnawaz/retailmind',
    },
  },
  {
    id: 'linux-systems',
    index: '02',
    code: 'FILE 02',
    title: 'LINUX SYSTEMS',
    shortTab: '02 · LINUX',
    type: 'ONGOING EXPLORATION',
    status: 'ONGOING',
    overview:
      'Experimenting with CachyOS, Hyprland, Linux workflows, desktop customization and system performance.',
    question: 'What makes a system feel like your own?',
    placeholderLabel: 'CACHYOS + HYPRLAND // DESKTOP CAPTURE PENDING',
  },
  {
    id: 'nayaklabs',
    index: '03',
    code: 'FILE 03',
    title: 'NAYAKLABS',
    shortTab: '03 · NAYAKLABS',
    type: 'PROFESSIONAL EXPERIENCE',
    status: 'ACTIVE',
    overview:
      'Full-stack intern, contributing to frontend development across most of the startup’s products.',
    question: 'How do you make a complex product feel intuitive?',
    placeholderLabel: 'APPROVED SCREENSHOT PENDING // NDA',
    link: {
      label: 'NAYAKLABS.XYZ',
      url: 'https://nayaklabs.xyz/',
    },
  },
  {
    id: 'future',
    index: '04',
    code: 'FILE 04',
    title: 'FUTURE WORK',
    shortTab: '04 · FUTURE',
    type: 'FUTURE WORK',
    status: 'EVIDENCE PENDING',
    overview: 'Still an open question.',
    placeholderLabel: 'EVIDENCE PENDING',
    isPlaceholder: true,
  },
] as const

export interface InterestEntry {
  readonly id: 'fashion' | 'bikes' | 'films' | 'gaming' | 'photography' | 'design'
  readonly index: string
  readonly frameCode: string
  readonly title: string
  readonly observation: string
  readonly placeholderLabel: string
}

export const INTEREST_ENTRIES: readonly InterestEntry[] = [
  {
    id: 'fashion',
    index: '01',
    frameCode: '01A',
    title: 'Fashion',
    observation: 'I notice the cut of a coat first, then how it moves.',
    placeholderLabel: 'FASHION // PHOTO PENDING',
  },
  {
    id: 'bikes',
    index: '02',
    frameCode: '02A',
    title: 'Bikes',
    observation: 'I like seeing how the machine fits the rider.',
    placeholderLabel: 'BIKES // PHOTO PENDING',
  },
  {
    id: 'films',
    index: '03',
    frameCode: '03A',
    title: 'Films',
    observation: 'I keep thinking about the pause before a cut.',
    placeholderLabel: 'FILMS // PHOTO PENDING',
  },
  {
    id: 'gaming',
    index: '04',
    frameCode: '04A',
    title: 'Gaming',
    observation: 'I notice the split second between a button press and a response.',
    placeholderLabel: 'GAMING // PHOTO PENDING',
  },
  {
    id: 'photography',
    index: '05',
    frameCode: '05A',
    title: 'Photography',
    observation: 'I like the moment a shadow becomes the subject.',
    placeholderLabel: 'PHOTOGRAPHY // PHOTO PENDING',
  },
  {
    id: 'design',
    index: '06',
    frameCode: '06A',
    title: 'Design',
    observation: 'I keep taking things out until the hierarchy is clear.',
    placeholderLabel: 'DESIGN // PHOTO PENDING',
  },
] as const

export const INTERESTS: readonly string[] = INTEREST_ENTRIES.map((i) => i.title)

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
