import { plates } from '../../config/art'
import { useEffect, useRef, useState } from 'react'
import { ARCHIVE_FILES, CONTACTS, FACTS, INTEREST_ENTRIES, SUBJECT } from '../../config/content'
import smallPortrait from '../../assets/portrait-small.webp'
import '../../styles/mobile.css'

const NAV_ITEMS = [
  { id: 'identity', index: '01', label: 'Identity' },
  { id: 'background', index: '02', label: 'Background' },
  { id: 'work', index: '03', label: 'Work' },
  { id: 'interests', index: '04', label: 'Interests' },
  { id: 'contact', index: '05', label: 'Contact' },
] as const

/**
 * Intentionally minimal Mobile & Tablet Portfolio.
 * Native vertical scrolling, zero Three.js/GSAP downloads, zero WebGL initialization.
 */
export function MobilePortfolio() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        menuBtnRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <div className="mobile-edition" data-edition="mobile">
      <div className="mobile-shell">
        <header className="m-header">
          <a href="#identity" className="m-wordmark" aria-label="Wafiq — top">
            <span className="m-wordmark-pip" aria-hidden="true" />
            <span>{SUBJECT.name}</span>
          </a>

          <button
            ref={menuBtnRef}
            type="button"
            className="m-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-panel"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span>{menuOpen ? 'CLOSE' : 'MENU'}</span>
          </button>
        </header>

        <nav
          id="mobile-nav-panel"
          className="m-nav-panel"
          aria-label="Portfolio sections"
          hidden={!menuOpen}
        >
          <ul className="m-nav-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="m-nav-link" onClick={() => setMenuOpen(false)}>
                  <span>
                    <span className="m-nav-index">{item.index}</span>
                    {item.label.toUpperCase()}
                  </span>
                  <span aria-hidden="true">→</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main>
          {/* 01 — Identity */}
          <section id="identity" className="m-section m-identity" aria-labelledby="m-heading-name">
            <div className="m-identity-grid">
              <div>
                <div className="m-eyebrow">
                  <span className="m-red-square" aria-hidden="true" />
                  <span>{SUBJECT.base.toUpperCase()}</span>
                </div>
                <h1 id="m-heading-name" className="m-name">
                  {SUBJECT.name}
                </h1>
                <p className="m-role">{SUBJECT.role}</p>
                <p className="m-intro">{SUBJECT.intro}</p>
              </div>

              <div className="m-portrait-wrap">
                <img
                  src={smallPortrait}
                  width="620"
                  height="759"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                  alt="Wafiq"
                />
              </div>
            </div>
          </section>

          {/* 02 — Background: Education & NayakLabs Internship */}
          <section id="background" className="m-section" aria-labelledby="m-head-bg">
            <div className="m-section-head">
              <h2 id="m-head-bg" className="m-section-label">
                BACKGROUND
              </h2>
              <span className="m-section-index">02</span>
            </div>

            <dl className="m-facts">
              {FACTS.map((fact) => (
                <div className="m-fact-row" key={fact.id}>
                  <dt className="m-fact-label">{fact.label}</dt>
                  <dd className="m-fact-value">{fact.value}</dd>
                  {fact.detail && <dd className="m-fact-detail">{fact.detail}</dd>}
                </div>
              ))}
            </dl>
          </section>

          {/* 03 — Work: Expandable rows */}
          <section id="work" className="m-section" aria-labelledby="m-head-work">
            <div className="m-section-head">
              <h2 id="m-head-work" className="m-section-label">
                WORK &amp; SYSTEMS
              </h2>
              <span className="m-section-index">03</span>
            </div>

            <div className="m-work-list">
              {ARCHIVE_FILES.map((entry) => (
                <details
                  key={entry.id}
                  className={`m-work-item ${entry.isPlaceholder ? 'is-placeholder' : ''}`}
                >
                  <summary className="m-work-summary">
                    <span className="m-work-index">{entry.index}</span>
                    <span className="m-work-title-wrap">
                      <span className="m-work-title">{entry.title}</span>
                      <span className="m-work-status">
                        {entry.type} · {entry.status}
                      </span>
                    </span>
                    <span className="m-work-toggle" aria-hidden="true">
                      +
                    </span>
                  </summary>

                  <div className="m-work-body">
                    <p className="m-work-summary-text">{entry.overview}</p>
                    {entry.question && <p className="m-work-detail-text">{entry.question}</p>}
                    {entry.link && (
                      <a
                        className="m-work-link"
                        href={entry.link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {entry.link.label} ↗
                      </a>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </section>

          {/* 04 & 05 — Two-column on tablet landscape */}
          <div className="m-two-col">
            <section id="interests" className="m-section" aria-labelledby="m-head-interests">
              <div className="m-section-head">
                <h2 id="m-head-interests" className="m-section-label">
                  INTERESTS
                </h2>
                <span className="m-section-index">04</span>
              </div>

              <span className="m-caption">AI illustrations</span>
              <ul className="m-interests">
                {INTEREST_ENTRIES.map((item) => (
                  <li key={item.id}>
                    <img width="452" height="564" loading="lazy" src={plates[item.id]} alt="" />
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.observation}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section id="contact" className="m-section" aria-labelledby="m-head-contact">
              <div className="m-section-head">
                <h2 id="m-head-contact" className="m-section-label">
                  CONTACT
                </h2>
                <span className="m-section-index">05</span>
              </div>

              <div className="m-contacts">
                {CONTACTS.map((item) => (
                  <div className="m-contact-row" key={item.id}>
                    <span className="m-contact-label">{item.label}</span>
                    {item.status === 'verified' && item.href ? (
                      <a
                        className="m-contact-link"
                        href={item.href}
                        target={item.href.startsWith('http') ? '_blank' : undefined}
                        rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      >
                        {item.value} ↗
                      </a>
                    ) : (
                      <span className="m-contact-value">{item.value}</span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </main>

        <p className="m-desktop-note" role="note">
          {SUBJECT.desktopHint}
        </p>

        <footer className="m-footer">
          <span>WAFIQ · AN UNFINISHED PROFILE</span>
          <span>{SUBJECT.base.toUpperCase()}</span>
        </footer>
      </div>
    </div>
  )
}
