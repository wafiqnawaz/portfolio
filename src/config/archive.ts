import labs from '../assets/work/2.webp'
import linux from '../assets/work/1.webp'
import portfolioWave from '../assets/work/0.webp'
import remiOverview from '../assets/work/remi-overview.webp'

const categories = [
  { id: 'experience', name: 'Experience', cover: 'steps' },
  { id: 'experiments', name: 'Experiments', cover: 'loops' },
  { id: 'education', name: 'Education', cover: 'folds' },
  { id: 'field-notes', name: 'Field Notes', cover: 'waves' },
] as const

type CollectionId = (typeof categories)[number]['id']

export interface ArchiveLink {
  readonly label: string
  readonly url: string
}

export interface ArchiveRecord {
  id: string
  collectionId: CollectionId
  title: string
  description: string
  kind: 'image' | 'note' | 'pdf' | 'document'
  previewSrc?: string
  originalSrc?: string
  aspectRatio: number
  isSample: boolean
  altText: string
  typeLabel?: string
  noteEyebrow?: string
  noteHeading?: string
  noteMeta?: string
  links?: readonly ArchiveLink[]
  link?: ArchiveLink
}

// Verified profile records, project snapshots and technical notes supplied by Wafiq.
const records: ArchiveRecord[] = [
  {
    id: 'nayaklabs',
    collectionId: 'experience',
    title: 'NayakLabs',
    kind: 'note',
    typeLabel: 'Verified experience · Concept art',
    description:
      'Full-stack intern at NayakLabs, contributing to frontend development across most of the startup’s products. Focused on clear interaction flows and maintainable web interfaces.',
    altText: 'NayakLabs concept art with curved architectural fins',
    previewSrc: labs,
    originalSrc: labs,
    aspectRatio: 1.6,
    isSample: false,
    link: { label: 'NayakLabs.xyz', url: 'https://nayaklabs.xyz/' },
  },
  {
    id: 'remi-experiment',
    collectionId: 'experiments',
    title: 'REMI / RetailMind',
    kind: 'image',
    typeLabel: 'Full-stack project · Demo data',
    description:
      'A guest-first retail analytics web app built with React 19, Vite 8, Recharts, FastAPI, PostgreSQL, SQLAlchemy Async and NumPy. Includes sales analysis, Holt-Winters demand forecasting, K-Means product segmentation, and an illustrative pricing simulator on a 90-day synthetic dataset.',
    altText: 'ReMi dashboard overview running on synthetic 90-day demo data',
    previewSrc: remiOverview,
    originalSrc: remiOverview,
    aspectRatio: 1.6,
    isSample: false,
    links: [
      { label: 'Live demo', url: 'https://retailmind-six.vercel.app/' },
      { label: 'Source code', url: 'https://github.com/wafiqnawaz/retailmind' },
    ],
  },
  {
    id: 'portfolio-build',
    collectionId: 'experiments',
    title: 'Look Closer Portfolio',
    kind: 'note',
    typeLabel: 'Frontend experiment · Source code',
    description:
      'This site itself: built with React, TypeScript, Vite, Three.js, GSAP/ScrollTrigger and Lenis on desktop, paired with a separate lightweight HTML/CSS mobile edition that loads zero WebGL or animation bundles.',
    altText: 'Optical wave concept artwork representing the portfolio build',
    previewSrc: portfolioWave,
    originalSrc: portfolioWave,
    aspectRatio: 1.6,
    isSample: false,
    links: [
      { label: 'Source code', url: 'https://github.com/wafiqnawaz/portfolio' },
      { label: 'GitHub profile', url: 'https://github.com/wafiqnawaz' },
    ],
  },
  {
    id: 'svyasa-btech',
    collectionId: 'education',
    title: 'BTech CSE (Cybersecurity)',
    kind: 'note',
    typeLabel: 'Education · S-VYASA',
    description:
      'Pursuing a Bachelor of Technology in Computer Science and Engineering with a specialization in Cybersecurity at S-VYASA, Bengaluru. Originally from Ballari, Karnataka.',
    altText: 'Education profile note for BTech CSE (Cybersecurity) at S-VYASA, Bengaluru',
    noteEyebrow: 'EDUCATION RECORD',
    noteHeading: 'BTech CSE\n(Cybersecurity)',
    noteMeta: 'S-VYASA · Bengaluru, India',
    aspectRatio: 1.35,
    isSample: false,
    links: [
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/wafiqnawaz/' },
      { label: 'GitHub', url: 'https://github.com/wafiqnawaz' },
    ],
  },
  {
    id: 'linux-systems',
    collectionId: 'field-notes',
    title: 'Linux Systems',
    kind: 'note',
    typeLabel: 'Technical field note · Concept art',
    description:
      'Daily experimentation with CachyOS, Hyprland, tiling window workflows, desktop customization, shell tooling and system performance tuning.',
    altText: 'Linux Systems concept art with nested geometry',
    previewSrc: linux,
    originalSrc: linux,
    aspectRatio: 1.6,
    isSample: false,
  },
]

export const ARCHIVE_COPY = {
  headlineLine1: 'ALLEGATIONS OF',
  headlineLine2: 'COMPETENCE.',
  supporting:
    'Verified experience, engineering experiments, education and Linux field notes. Independent verification is encouraged.',
  empty: 'No public documents published in this folder yet.',
} as const

// Fictional specimens are strictly isolated to the explicit `build:demo` review build.
export const sampleMode = import.meta.env.MODE === 'demo'

function sample(
  collectionId: CollectionId,
  id: string,
  title: string,
  description: string,
  aspectRatio = 0.75,
): ArchiveRecord {
  const path = import.meta.env.BASE_URL + 'specimens/' + id
  return {
    id,
    collectionId,
    title,
    description,
    kind: 'pdf',
    previewSrc: path + '.webp',
    originalSrc: path + '.pdf',
    aspectRatio,
    isSample: true,
    altText: 'Sample • ' + title + '. ' + description,
  }
}

const sampleRecords = sampleMode
  ? [
      sample('experience', 'offer', 'Internship offer', 'A fictional invitation to prototype a keyboard-accessible library catalogue.'),
      sample('experience', 'summary', 'Placement outline', 'A six-week plan from observing readers to sharing a working model.'),
      sample('experience', 'report', 'Weekly report', 'A focus order test plan for filtering a book search.'),
      sample('experiments', 'notebook', 'Routing notebook', 'A diagram tracing a request from client to server.'),
      sample('education', 'course', 'Network foundations', 'An unissued technical course certificate.', 13 / 9),
      sample('education', 'workshop', 'Accessible interfaces', 'An unissued workshop certificate.', 13 / 9),
      sample('field-notes', 'desktop', 'Linux desktop study', 'A fictional desktop with two overlapping windows.', 1.6),
    ]
  : []

export const collections = categories.map((category) => ({
  ...category,
  files: [...records, ...sampleRecords].filter(
    (file) => file.collectionId === category.id && (sampleMode || !file.isSample),
  ),
}))
