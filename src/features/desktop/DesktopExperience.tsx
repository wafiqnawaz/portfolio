import { OpeningExperience } from '../opening/OpeningExperience'
import '../../styles/opening.css'
import '../../styles/records.css'
import '../../styles/beyond.css'

/**
 * Lazy-loaded Desktop Cinematic Experience wrapper.
 * Importing `opening.css` and `OpeningExperience` strictly inside this dynamic boundary
 * guarantees mobile & touch tablets never download Three.js, GSAP, Earth data, or desktop CSS.
 */
export function DesktopExperience() {
  return <OpeningExperience />
}

export default DesktopExperience
