/**
 * Shared typed manifest for Side Quests (Beyond the Terminal) — Desktop & Mobile.
 *
 * Replace any entry here (image import, alt text, title, description, natural
 * dimensions, optional objectPosition, and credit) without modifying gallery code.
 *
 * Current assets are temporary licensed placeholder photographs sourced from
 * Unsplash via Picsum Photos (see src/assets/interests/ATTRIBUTION.md).
 * They are NOT Wafiq's own photography or personal experiences.
 */

import narrowStreet from '../assets/interests/01-narrow-street.webp'
import everydayCarry from '../assets/interests/02-everyday-carry.webp'
import weatheredDoor from '../assets/interests/03-weathered-door.webp'
import vinylStylus from '../assets/interests/04-vinyl-stylus.webp'
import ridgeSwitchback from '../assets/interests/05-ridge-switchback.webp'
import desertRidges from '../assets/interests/06-desert-ridges.webp'
import vaultedHall from '../assets/interests/07-vaulted-hall.webp'
import harborRigging from '../assets/interests/08-harbor-rigging.webp'
import snowedCoupe from '../assets/interests/09-snowed-coupe.webp'
import alpineValley from '../assets/interests/10-alpine-valley.webp'

export type InterestImage = {
  id: string
  src: string
  alt: string
  title: string
  description: string
  width: number
  height: number
  objectPosition?: string
  credit?: string
}

export const SIDE_QUESTS_COPY = {
  headlineLine1: 'EXTREMELY IMPORTANT',
  headlineLine2: 'SIDE QUESTS.',
  supporting: 'None of these were on the syllabus. All of them somehow became a priority.',
  instruction: 'Move to explore · Click to look closer.',
  placeholderFlag: 'Placeholder photo · Replace before publish',
  closeLabel: 'Close photograph',
} as const

export const INTEREST_IMAGES: readonly InterestImage[] = [
  {
    id: 'narrow-street',
    src: narrowStreet,
    alt: 'Narrow cobblestone street framed by brick and glass city buildings leading toward a pale blue sky',
    title: 'Placeholder 01 · Street Line',
    description:
      'Temporary licensed photograph holding a slot for Wafiq’s own photography and reflection. Replace this image and note in src/config/interests.ts.',
    width: 810,
    height: 1080,
    objectPosition: '50% 50%',
    credit: 'Photo by Nicholas Swanson · Unsplash License',
  },
  {
    id: 'everyday-carry',
    src: everydayCarry,
    alt: 'Flat lay of headphones, sunglasses, wristwatch, wallet, notebook, pen, and pocket tools on dark slate',
    title: 'Placeholder 02 · Objects Laid Flat',
    description:
      'Temporary licensed photograph reserving space for a personal frame about everyday tools and craft. Swap both asset and writing before publishing.',
    width: 1280,
    height: 842,
    objectPosition: '50% 50%',
    credit: 'Photo by Vadim Sherbakov · Unsplash License',
  },
  {
    id: 'weathered-door',
    src: weatheredDoor,
    alt: 'Aged wooden double doorway set inside worn limestone masonry and shuttered upper windows',
    title: 'Placeholder 03 · Stone Threshold',
    description:
      'Temporary licensed photograph standing in for a future personal frame and note. Kept here solely to review pacing, aspect ratio, and story layout.',
    width: 720,
    height: 1080,
    objectPosition: '50% 42%',
    credit: 'Photo by Paul Evans · Unsplash License',
  },
  {
    id: 'vinyl-stylus',
    src: vinylStylus,
    alt: 'Close-up of a turntable needle hovering above the outer groove of a vinyl record in soft light',
    title: 'Placeholder 04 · First Groove',
    description:
      'Temporary licensed photograph holding a slot for sound, film, or late-night listening notes once Wafiq supplies his own photograph.',
    width: 1280,
    height: 853,
    objectPosition: '50% 50%',
    credit: 'Photo by Luke Chesser · Unsplash License',
  },
  {
    id: 'ridge-switchback',
    src: ridgeSwitchback,
    alt: 'Monochrome photograph of a narrow dirt path winding along a dark mountain slope toward distant snow peaks',
    title: 'Placeholder 05 · Quiet Switchback',
    description:
      'Temporary licensed monochrome photograph testing high-contrast tonal balance against the light gallery ground. Not Wafiq’s own photograph.',
    width: 717,
    height: 1080,
    objectPosition: '50% 52%',
    credit: 'Photo by Dorothy Lin · Unsplash License',
  },
  {
    id: 'desert-ridges',
    src: desertRidges,
    alt: 'Sunlit rolling golden hills stretching under a clear deep blue sky across a wide arid landscape',
    title: 'Placeholder 06 · Open Horizon',
    description:
      'Temporary licensed landscape photograph holding a wide-aspect slot in the spatial wall. Replace the source and caption directly in src/config/interests.ts.',
    width: 1280,
    height: 960,
    objectPosition: '50% 55%',
    credit: 'Photo by Jeffrey Kam · Unsplash License',
  },
  {
    id: 'vaulted-hall',
    src: vaultedHall,
    alt: 'Symmetric interior view looking down a tall arched concrete hall illuminated with warm amber light',
    title: 'Placeholder 07 · Ribbed Light',
    description:
      'Temporary licensed architectural photograph standing in for a personal observation. Used here to evaluate portrait framing inside the expanded reader.',
    width: 820,
    height: 1080,
    objectPosition: '50% 45%',
    credit: 'Photo by Jeff Sheldon · Unsplash License',
  },
  {
    id: 'harbor-rigging',
    src: harborRigging,
    alt: 'Seabird perched with outstretched wings on mooring lines beside a weathered boat hull over calm sunlit water',
    title: 'Placeholder 08 · Still Mooring',
    description:
      'Temporary licensed photograph occupying a calm coastal slot while personal imagery is curated. Not represented as Wafiq’s own photograph or trip.',
    width: 1280,
    height: 853,
    objectPosition: '50% 52%',
    credit: 'Photo by Tyler Wanlass · Unsplash License',
  },
  {
    id: 'snowed-coupe',
    src: snowedCoupe,
    alt: 'Vintage muted-green automobile covered with snow parked beside a worn plaster facade and dark windows',
    title: 'Placeholder 09 · Weathered Metal',
    description:
      'Temporary licensed photograph standing in for a personal photograph about machines, texture, or design details. Replace before release.',
    width: 741,
    height: 1080,
    objectPosition: '50% 58%',
    credit: 'Photo by Kristian Karlsson · Unsplash License',
  },
  {
    id: 'alpine-valley',
    src: alpineValley,
    alt: 'Steep snow-dusted mountain ridges framing a rugged high-altitude valley beneath drifting clouds',
    title: 'Placeholder 10 · High Pass',
    description:
      'Temporary licensed photograph completing the ten-frame balanced placeholder set (five portraits, five landscapes). Swap directly from src/config/interests.ts.',
    width: 1024,
    height: 683,
    objectPosition: '50% 48%',
    credit: 'Photo by Go Wild · Unsplash License',
  },
] as const
