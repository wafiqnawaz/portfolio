import labs from '../assets/work/2.webp'
import linux from '../assets/work/1.webp'

const categories = [
  { id: 'experience', name: 'Experience', cover: 'steps' },
  { id: 'recommendations', name: 'Recommendations', cover: 'loops' },
  { id: 'credentials', name: 'Credentials', cover: 'folds' },
  { id: 'field-notes', name: 'Field Notes', cover: 'waves' },
] as const

type CollectionId = (typeof categories)[number]['id']
export interface ArchiveRecord {
  id: string
  collectionId: CollectionId
  title: string
  description: string
  kind: 'image' | 'note' | 'pdf' | 'document'
  previewSrc: string
  originalSrc: string
  aspectRatio: number
  isSample: boolean
  altText: string
  link?: { label: string; url: string }
}

// Existing profile notes are distinct from documentary evidence.
const records: ArchiveRecord[] = [
  {
    id: 'nayaklabs', collectionId: 'experience', title: 'NayakLabs', kind: 'note',
    description: 'Full-stack intern, contributing to frontend development across most of the startup’s products. How do you make a complex product feel intuitive?',
    altText: 'NayakLabs concept art with curved architectural fins',
    previewSrc: labs, originalSrc: labs, aspectRatio: 1.6, isSample: false,
    link: { label: 'NayakLabs.xyz', url: 'https://nayaklabs.xyz/' },
  },
  {
    id: 'linux-systems', collectionId: 'field-notes', title: 'Linux Systems', kind: 'note',
    description: 'Experimenting with CachyOS, Hyprland, Linux workflows, desktop customization and system performance. What makes a system feel like your own?',
    altText: 'Linux Systems concept art with nested geometry',
    previewSrc: linux, originalSrc: linux, aspectRatio: 1.6, isSample: false,
  },
]

export const ARCHIVE_COPY = {
  headlineLine1: 'ALLEGATIONS OF',
  headlineLine2: 'COMPETENCE.',
  supporting:
    'Documents suggesting that I occasionally know what I’m doing. Independent verification is encouraged.',
  empty: 'No evidence has surfaced. Yet.',
} as const

export const sampleMode = import.meta.env.DEV || import.meta.env.MODE === 'demo'

function sample(collectionId: CollectionId, id: string, title: string, description: string, aspectRatio = 0.75): ArchiveRecord {
  const path = import.meta.env.BASE_URL + 'specimens/' + id
  return { id, collectionId, title, description, kind: 'pdf', previewSrc: path + '.webp',
    originalSrc: path + '.pdf', aspectRatio, isSample: true, altText: 'Sample • ' + title + '. ' + description }
}

const sampleRecords = sampleMode ? [
  sample('experience', 'offer', 'Internship offer', 'A fictional invitation to prototype a keyboard-accessible library catalogue.'),
  sample('experience', 'summary', 'Placement outline', 'A six-week plan from observing readers to sharing a working model.'),
  sample('experience', 'report', 'Weekly report', 'A focus order test plan for filtering a book search.'),
  sample('recommendations', 'reference', 'Professional reference', 'A template for describing a design decision observed at work.'),
  sample('recommendations', 'academic', 'Academic reference', 'Prompts for an instructor to discuss an evolving argument.'),
  sample('recommendations', 'peer', 'Peer feedback', 'A critique of reading order and shortcut placement.', 1),
  sample('credentials', 'course', 'Network foundations', 'An unissued technical course certificate.', 13 / 9),
  sample('credentials', 'workshop', 'Accessible interfaces', 'An unissued workshop certificate.', 13 / 9),
  sample('credentials', 'participation', 'Open systems day', 'An unissued participation certificate.', 13 / 9),
  sample('field-notes', 'desktop', 'Linux desktop study', 'A fictional desktop with two overlapping windows.', 1.6),
  sample('field-notes', 'notebook', 'Routing notebook', 'A diagram tracing a request from client to server.'),
  sample('field-notes', 'event', 'Open studio', 'A contact sheet of three imagined installations.'),
] : []

export const collections = categories.map(category => ({
  ...category,
  files: [...records, ...sampleRecords].filter(file => file.collectionId === category.id && (sampleMode || !file.isSample)),
}))
