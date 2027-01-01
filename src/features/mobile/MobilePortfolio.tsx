import { useEffect, useRef, useState } from 'react'
import { ARCHIVE_COPY, collections, sampleMode } from '../../config/archive'
import {
  CONTACT_COPY,
  CONTACTS,
  FACTS,
  FEATURED_WORK as entry,
  HOME_COPY,
  SITE_IDENTITY,
  SUBJECT,
} from '../../config/content'
import { INTEREST_IMAGES, SIDE_QUESTS_COPY } from '../../config/interests'
import { PRIMARY_PROJECT } from '../../config/projects'
import smallPortrait from '../../assets/portrait-small.webp'
import '../../styles/mobile.css'

const NAV_ITEMS = [
  { id: 'identity', index: '01', label: 'Identity' },
  { id: 'background', index: '02', label: 'About' },
  { id: 'work', index: '03', label: 'Work' },
  { id: 'archive', index: '04', label: 'Archive' },
  { id: 'interests', index: '05', label: 'Interests' },
  { id: 'contact', index: '06', label: 'Contact' },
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
          <a href="#identity" className="m-wordmark" aria-label="Wafiq Nawaz — top" onClick={() => setMenuOpen(false)}>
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
                <h1 id="m-heading-name" className="m-name" aria-label="Wafiq Nawaz">
                  {HOME_COPY.headlineLine1}
                  <br />
                  {HOME_COPY.headlineLine2}
                </h1>
                <p className="m-role">{SITE_IDENTITY.subtitle}</p>
                <p className="m-intro">{HOME_COPY.supporting}</p>
                <p className="m-identity-line">{HOME_COPY.identity}</p>
              </div>

              <div className="m-portrait-wrap">
                <img
                  src={smallPortrait}
                  width="616"
                  height="728"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                  alt="Wafiq Nawaz"
                />
              </div>
            </div>
          </section>

          {/* 02 — Background: About, Education & NayakLabs Internship */}
          <section id="background" className="m-section" aria-labelledby="m-head-bg">
            <div className="m-section-head">
              <h2 id="m-head-bg" className="m-section-label">
                ABOUT
              </h2>
              <span className="m-section-index">02</span>
            </div>

            <p className="m-lead-line">
              {SUBJECT.leadLine1} {SUBJECT.leadLine2}
            </p>
            <p className="m-about-intro">{SUBJECT.intro}</p>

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
                WORK RECORDS
              </h2>
              <span className="m-section-index">03</span>
            </div>

            <div className="m-work-list">
              <details className="m-work-item" open>
                <summary className="m-work-summary">
                  <span className="m-work-index">01</span>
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
                  <figure className="m-work-figure">
                    <img
                      src={PRIMARY_PROJECT.views[0].src}
                      width={PRIMARY_PROJECT.views[0].width}
                      height={PRIMARY_PROJECT.views[0].height}
                      loading="lazy"
                      decoding="async"
                      alt={PRIMARY_PROJECT.views[0].alt}
                    />
                    <figcaption>{PRIMARY_PROJECT.datasetNote}</figcaption>
                  </figure>
                  <p className="m-work-summary-text">{entry.overview}</p>
                  <p className="m-work-tech-text">{PRIMARY_PROJECT.technical}</p>
                  <dl className="m-case-list">
                    <div>
                      <dt>Problem</dt>
                      <dd>{PRIMARY_PROJECT.caseStudy.problem}</dd>
                    </div>
                    <div>
                      <dt>What’s in the public demo</dt>
                      <dd>
                        <ul>
                          {PRIMARY_PROJECT.caseStudy.features.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                    <div>
                      <dt>Architecture</dt>
                      <dd>{PRIMARY_PROJECT.caseStudy.architecture}</dd>
                    </div>
                    <div>
                      <dt>Challenges &amp; limitations</dt>
                      <dd>
                        <ul>
                          {PRIMARY_PROJECT.caseStudy.challenges.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  </dl>
                  <div className="m-work-links">
                    {entry.demoLink && (
                      <a
                        className="m-work-link m-work-link-primary"
                        href={entry.demoLink.url}
                        aria-label={entry.demoLink.ariaLabel}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {entry.demoLink.label} ↗
                      </a>
                    )}
                    {entry.link && (
                      <a
                        className="m-work-link"
                        href={entry.link.url}
                        aria-label={entry.link.ariaLabel}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {entry.link.label} ↗
                      </a>
                    )}
                  </div>
                </div>
              </details>
            </div>
          </section>

          <section id="archive" className="m-section" aria-labelledby="m-head-archive">
            <div className="m-section-head">
              <h2 id="m-head-archive" className="m-section-label">THE ARCHIVE</h2>
              <span className="m-section-index">04</span>
            </div>
            <p className="m-archive-title">
              {ARCHIVE_COPY.headlineLine1}
              <br />
              {ARCHIVE_COPY.headlineLine2}
            </p>
            <p className="m-supporting">{ARCHIVE_COPY.supporting}</p>
            {sampleMode && <p className="m-sample">Sample mode · Demonstration only</p>}
            {collections.map((group, i) => (
              <details key={group.id} className="m-work-item">
                <summary className="m-work-summary">
                  <span className="m-work-index">0{i + 1}</span>
                  <span className="m-work-title-wrap">
                    <span className="m-work-title">{group.name.toUpperCase()}</span>
                    <span className="m-work-status">{group.files.length} {group.files.length === 1 ? 'file' : 'files'}</span>
                  </span>
                  <span aria-hidden="true" className="m-work-toggle">+</span>
                </summary>
                {!group.files.length && <p>{ARCHIVE_COPY.empty}</p>}
                {group.files.map(file => (
                  <article key={file.id} className="m-file">
                    <h3>{file.title}</h3>
                    <p>{file.description}</p>
                    <div className="m-file-links">
                      {file.link && <a href={file.link.url} target="_blank" rel="noopener noreferrer">{file.link.label} ↗</a>}
                      {file.links?.map((item) => (
                        <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">{item.label} ↗</a>
                      ))}
                      {file.originalSrc && (
                        <a href={file.originalSrc} aria-label={'Open ' + (file.isSample ? 'sample ' : '') + file.title} target="_blank" rel="noopener noreferrer">
                          {file.isSample ? 'Sample · ' : ''}{file.kind === 'pdf' ? 'Open PDF' : file.kind === 'note' ? 'View concept art' : 'View screenshot'} ↗
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </details>
            ))}
          </section>

          {/* 05 & 06 — Two-column on tablet landscape */}
          <div className="m-two-col">
            <section id="interests" className="m-section" aria-labelledby="m-head-interests">
              <div className="m-section-head">
                <h2 id="m-head-interests" className="m-section-label">
                  INTERESTS
                </h2>
                <span className="m-section-index">05</span>
              </div>

              <p className="m-sub-headline">
                {SIDE_QUESTS_COPY.headlineLine1}
                <br />
                {SIDE_QUESTS_COPY.headlineLine2}
              </p>
              <p className="m-supporting">{SIDE_QUESTS_COPY.supporting}</p>
              <span className="m-caption">{SIDE_QUESTS_COPY.mobileInstruction}</span>
              <div className="m-sidequests">
                {INTEREST_IMAGES.map((item) => (
                  <details className="m-sq-item" key={item.id}>
                    <summary className="m-sq-summary" aria-label={`Inspect ${item.title}`}>
                      <img
                        src={item.src}
                        width={item.width}
                        height={item.height}
                        loading="lazy"
                        decoding="async"
                        alt={item.alt}
                        style={{ objectPosition: item.objectPosition ?? '50% 50%' }}
                      />
                    </summary>
                    <div className="m-sq-body">
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                      {item.credit && <p className="m-sq-credit">{item.credit}</p>}
                    </div>
                  </details>
                ))}
              </div>
            </section>

            <section id="contact" className="m-section" aria-labelledby="m-head-contact">
              <div className="m-section-head">
                <h2 id="m-head-contact" className="m-section-label">
                  CONTACT
                </h2>
                <span className="m-section-index">06</span>
              </div>

              <p className="m-sub-headline">
                {CONTACT_COPY.headlineLine1}
                <br />
                {CONTACT_COPY.headlineLine2}
              </p>
              <p className="m-supporting">{CONTACT_COPY.supporting}</p>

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
          <span>
            {SITE_IDENTITY.fullName} · {SITE_IDENTITY.subtitle}
          </span>
          <span>{SUBJECT.base.toUpperCase()}</span>
        </footer>
      </div>
    </div>
  )
}
