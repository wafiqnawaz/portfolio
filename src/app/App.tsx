import { Suspense, lazy, useEffect, useState } from 'react'
import { DESKTOP_EXPERIENCE_QUERY } from '../config/content'
import { MobilePortfolio } from '../features/mobile/MobilePortfolio'

// Strictly lazy-loaded only when viewport >= 1024px AND fine pointer with hover is available.
const DesktopExperience = lazy(() => import('../features/desktop/DesktopExperience'))

function matchesDesktop(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia(DESKTOP_EXPERIENCE_QUERY).matches
}

export function App() {
  const [isDesktop, setIsDesktop] = useState<boolean>(matchesDesktop)
  useEffect(() => {
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', isDesktop ? '#020304' : '#EEF4F8')
  }, [isDesktop])

  useEffect(() => {
    const mq = window.matchMedia?.(DESKTOP_EXPERIENCE_QUERY)
    if (!mq) return
    const update = () => setIsDesktop(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  if (!isDesktop) {
    return <MobilePortfolio />
  }

  return (
    <Suspense
      fallback={
      <div
        style={{
          minHeight: '100dvh',
          background: '#020304',
          color: '#EEF4F8',
        }}
        aria-busy="true"
        aria-label="Loading Wafiq Nawaz portfolio"
      >
          <span
            style={{
              position: 'absolute',
              left: '5%',
              top: '4vh',
              font: '800 34px/44px var(--font-display)',
              letterSpacing: '-.025em',
            }}
          >
            WAFIQ
          </span>
        </div>
      }
    >
      <DesktopExperience />
    </Suspense>
  )
}
