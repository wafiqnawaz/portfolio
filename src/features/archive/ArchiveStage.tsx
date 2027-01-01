import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { ARCHIVE_COPY, collections, sampleMode, type ArchiveRecord } from '../../config/archive'
import { smooth } from '../globe/signal'
import { easeOut, seg } from '../opening/motion'
import { Folder } from './Folder'
import '../../styles/archive.css'

gsap.registerPlugin(Flip)

export interface ArchiveHandle {
  applyProgress: (wa: number, ai: number, reduced: boolean) => void
  getFirstTabAnchor: () => { x: number; y: number } | null
}

type View =
  | { mode: 'overview' }
  | { mode: 'collection'; group: number; page: number }
  | { mode: 'reader'; group: number; page: number; index: number }
const overview: View = { mode: 'overview' }
const pageSize = 3

function Preview({ file }: { file: ArchiveRecord }) {
  const [failed, setFailed] = useState(false)
  if (!file.previewSrc) {
    return (
      <span className="note-card" role="img" aria-label={file.altText}>
        <span className="note-card-eyebrow">{file.noteEyebrow ?? 'PROFILE NOTE'}</span>
        <strong className="note-card-heading">
          {(file.noteHeading ?? file.title).split('\n').map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </strong>
        {file.noteMeta && <span className="note-card-meta">{file.noteMeta}</span>}
      </span>
    )
  }
  return failed ? <span className="unavailable">Preview unavailable</span> :
    <img draggable={false} src={file.previewSrc} alt={file.altText} onError={() => setFailed(true)} />
}

export const ArchiveStage = forwardRef<ArchiveHandle, { reducedMotion: boolean }>(
  function ArchiveStage({ reducedMotion }, ref) {
    const root = useRef<HTMLElement>(null)
    const [enabled, setEnabled] = useState(false)
    const active = useRef(false)
    const cleared = useRef(true)
    const [view, setView] = useState<View>(overview)
    const rail = view.mode !== 'overview'
    const group = rail ? collections[view.group] : undefined
    const files = group?.files ?? []
    const page = rail ? view.page : 0
    const offset = page * pageSize
    const spread = files.slice(offset, offset + pageSize)
    const selected = view.mode === 'reader' ? files[view.index] : undefined
    const motion = useRef<gsap.core.Timeline | null>(null)
    const pending = useRef<{ before: View; state?: Flip.FlipState; focus: string } | null>(null)
    const settle = useCallback(() => {
      motion.current?.progress(1).kill()
      motion.current = null
    }, [])

    // Capture the same physical folders or sheets before React changes their layout.
    const change = useCallback((next: View, focus: string) => {
      if (!active.current || !root.current) return
      settle()
      const movingFolders = view.mode === 'overview' || next.mode === 'overview' || view.group !== next.group
      const targets = root.current.querySelectorAll(movingFolders ? '.object' : '.sheet')
      const samePage = view.mode !== 'overview' && next.mode !== 'overview' && view.page === next.page
      const state = !reducedMotion && (movingFolders || samePage) ? Flip.getState(targets) : undefined
      pending.current = { before: view, state, focus }
      setView(next)
    }, [view, reducedMotion, settle])

    const pick = useCallback((i: number) => {
      if (view.mode === 'collection' && view.group === i) return
      change({ mode: 'collection', group: i, page: 0 }, '.case[aria-expanded=true]')
    }, [change, view])
    const read = (index: number) => {
      if (!rail || !files[index]) return
      const focus = view.mode === 'collection' ? '.reader-back'
        : index === 0 || (index > view.index && index < files.length - 1) ? '.turn-page button:last-child'
          : '.turn-page button:first-child'
      change({ mode: 'reader', group: view.group, page: Math.floor(index / pageSize), index }, focus)
    }
    const back = useCallback(() => {
      if (view.mode === 'reader') {
        change({ mode: 'collection', group: view.group, page: view.page }, '.sheet[data-index="' + view.index + '"]')
      } else if (view.mode === 'collection') {
        change(overview, '.case[data-group="' + collections[view.group].id + '"]')
      }
    }, [change, view])

    useImperativeHandle(ref, () => ({
      applyProgress(waRaw, aiRaw, reduced) {
        const el = root.current!
        const wa = reduced ? Number(waRaw >= 0.5) : waRaw
        const ai = reduced ? Number(aiRaw >= 0.5) : aiRaw
        const visible = wa > 0.25 && ai < 0.96
        const interactive = wa >= 0.92 && ai <= 0.01
        if (active.current !== interactive) {
          active.current = interactive
          setEnabled(interactive)
          if (!interactive) {
            pending.current = null
            settle()
          }
        }
        // Let an open sheet leave gently with the frosted pass. Reset once offstage.
        if (interactive) cleared.current = false
        if (!cleared.current && (!visible || ai >= 0.95)) {
          cleared.current = true
          setView(overview)
        }
        el.style.display = visible ? 'block' : 'none'
        el.style.visibility = visible ? 'visible' : 'hidden'
        if (!visible) return

        // Phase 2/3 of Work -> Archive: lift cleanly to Snow White after the frosted product plane settles.
        const fieldIn = smooth(seg(wa, 0.42, 0.68))
        el.style.backgroundColor = `rgba(238, 244, 248, ${fieldIn.toFixed(3)})`
        el.style.clipPath = 'none'

        const headIn = easeOut(seg(wa, 0.58, 0.90))
        const exitFade = ai > 0 ? smooth(seg(ai, 0.10, 0.58)) : 0
        const exitScale = ai > 0 && !reduced ? 1 + smooth(seg(ai, 0, 0.66)) * 0.06 : 1
        el.style.setProperty('--heading', String(headIn))
        el.style.setProperty('--leaving', String(exitFade))
        el.style.setProperty('--exit-scale', exitScale.toFixed(4))

        const row = el.querySelector<HTMLElement>('.case-row')
        const rowW = row?.clientWidth || window.innerWidth * 0.9
        const count = collections.length
        el.querySelectorAll<HTMLElement>('.case').forEach((btn, i) => {
          const start = 0.50 + 0.04 * i
          const sep = reduced ? 1 : easeOut(seg(wa, start, start + 0.30))
          const centerOffset = ((count - 1) / 2 - i) * (rowW / count) * 0.24
          btn.style.setProperty('--place', String(sep))
          btn.style.setProperty('--sep-x', `${(centerOffset * (1 - sep)).toFixed(2)}px`)
          btn.style.setProperty('--sep-s', (0.94 + 0.06 * sep).toFixed(4))
        })
      },
      getFirstTabAnchor() {
        const el = root.current
        if (!el) return null
        const tab = el.querySelector<HTMLElement>('.case[data-group="experience"] .case-tab')
        if (!tab) return null
        const prevDisplay = el.style.display
        const prevVis = el.style.visibility
        if (prevDisplay === 'none') {
          el.style.display = 'block'
          el.style.visibility = 'hidden'
        }
        const r = tab.getBoundingClientRect()
        if (prevDisplay === 'none') {
          el.style.display = prevDisplay
          el.style.visibility = prevVis
        }
        if (!r.width || !r.height) return null
        return { x: r.left + r.width * 0.28, y: r.top + r.height * 0.5 }
      },
    }), [settle])

    useLayoutEffect(() => {
      const el = root.current!
      const task = pending.current
      pending.current = null
      if (!task) return
      el.querySelector<HTMLElement>(task.focus)?.focus({ preventScroll: true })
      if (reducedMotion) return
      const { before, state } = task
      const opening = rail && (before.mode === 'overview' || before.group !== view.group)
      const timeline = motion.current = gsap.timeline()
      if (state) {
        timeline.add(Flip.from(state, {
          duration: opening ? 0.52 : 0.5,
          ease: 'power3.inOut', scale: true, prune: true,
        }), rail ? 0 : 0.2)
      }
      // Keep the returning headline clear until the small tab folders pass it.
      if (!rail) {
        timeline.from(el.querySelector('.archive-intro'), {
          opacity: 0, y: -12, duration: .24, clearProps: 'transform,opacity',
        }, .56)
      }
      if (opening) {
        const title = el.querySelector('.spread-title')
        if (title) timeline.from(title, { y: 8, opacity: 0, duration: .28, clearProps: 'transform,opacity' }, .43)
      }
      if (opening || (rail && view.mode === 'collection' && before.mode === 'collection')) {
        const leaves = el.querySelectorAll('.sheet')
        if (leaves.length) {
          timeline.fromTo(leaves, {
            x: (_, node) => el.clientWidth * .64 - node.offsetLeft - node.offsetWidth / 2,
            y: 24, scale: 0.64, opacity: 0, rotation: 0,
          }, {
            x: 0, y: 0, scale: 1, opacity: 1, rotation: 0, duration: 0.43, stagger: 0.075,
            ease: 'power3.out', clearProps: 'transform,opacity'
          }, opening ? 0.51 : 0)
        }
      }
      if (view.mode === 'reader' && before.mode === 'collection') {
        timeline.from(el.querySelector('.record-reader'), { y: 12, opacity: 0, duration: .32, clearProps: 'transform,opacity' }, .16)
      }
      if (view.mode === 'reader' && before.mode !== 'overview' && before.page !== view.page) {
        timeline.from(el.querySelector('.sheet.chosen'), { opacity: 0, y: 14, duration: 0.45, clearProps: 'transform,opacity' })
      }
    }, [view, rail, reducedMotion])

    useLayoutEffect(() => {
      window.addEventListener('resize', settle)
      return () => {
        window.removeEventListener('resize', settle)
        settle()
      }
    }, [settle, reducedMotion])

    useEffect(() => {
      if (!enabled || !rail) return
      const key = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          e.preventDefault()
          back()
        }
      }
      window.addEventListener('keydown', key)
      return () => window.removeEventListener('keydown', key)
    }, [back, enabled, rail])

    return (
      <section className="archive" ref={root} aria-label="The Archive" inert={!enabled}
        data-mode={view.mode} aria-hidden={!enabled}>
        <div className="archive-body">
          {!rail && <header className="archive-intro">
            <h2>{ARCHIVE_COPY.headlineLine1}<br />{ARCHIVE_COPY.headlineLine2}</h2>
            <div>
              <p>{ARCHIVE_COPY.supporting}</p>
              {sampleMode && <span className="sample-flag">Sample mode · Demonstration only</span>}
            </div>
          </header>}
          {rail && <button className="all-folders" onClick={() => change(overview, '.case[data-group="' + group!.id + '"]')}>← All folders</button>}
          <nav className="case-row" aria-label="Collections">
            {collections.map((collection, i) => (
              <Folder key={collection.id} group={collection} rail={rail} index={i} active={rail && view.group === i}
                reduce={reducedMotion} onPick={pick} />
            ))}
          </nav>
          <div id="archive-spread">
            {group && rail && <>
              {!selected && <div className="spread-title">
                <h2>{group.name}</h2>
                {sampleMode && <span className="sample-flag">Sample mode · Demonstration only</span>}
              </div>}
              {!files.length && <p className="archive-empty">{ARCHIVE_COPY.empty}</p>}
              {spread.map((file, i) => {
                const chosen = file === selected
                const index = offset + i
                const shift = i - (spread.length - 1) / 2
                return (
                  <button className={'sheet' + (chosen ? ' chosen' : '')} key={file.id} data-index={index}
                    data-flip-id={'sheet-' + file.id} aria-label={'Inspect ' + file.title} disabled={!!selected}
                    aria-hidden={!!selected && !chosen} onClick={() => read(index)}
                    style={{ '--ratio': file.aspectRatio, '--shift': shift } as CSSProperties}>
                    <span className="stock">
                      <Preview file={file} />
                      {!chosen && <span className="file-caption">{file.title}
                        <span>{file.isSample ? 'Sample ' : ''}{file.kind}</span>
                      </span>}
                    </span>
                  </button>
                )
              })}
              {view.mode === 'collection' && files.length > pageSize &&
                <div className="spread-controls">
                  <button disabled={!page} onClick={() => change({ ...view, page: page - 1 }, '.file-list')}>← Previous</button>
                  <select className="file-list" aria-label="Find a record" value="" onChange={e => read(Number(e.target.value))}>
                    <option disabled value="">{offset + 1}–{offset + spread.length} of {files.length} · Find a record</option>
                    {files.map((f, i) => <option key={f.id} value={i}>{f.title}</option>)}
                  </select>
                  <button disabled={offset + pageSize >= files.length} onClick={() => change({ ...view, page: page + 1 }, '.file-list')}>Next →</button>
                </div>}
              {selected && view.mode === 'reader' &&
                <article className="record-reader" aria-live="polite">
                  <button className="reader-back" onClick={back}>← Back to {group.name}</button>
                  <p className="file-type">
                    {selected.isSample
                      ? 'Sample • Demonstration only'
                      : selected.typeLabel ?? (selected.kind === 'note' ? 'Profile note' : selected.kind)}
                  </p>
                  <h2>{selected.title}</h2>
                  <p>{selected.description}</p>
                  <div className="originals">
                    {selected.link && <a href={selected.link.url} target="_blank" rel="noopener noreferrer">{selected.link.label} ↗</a>}
                    {selected.links?.map((item) => (
                      <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">
                        {item.label} ↗
                      </a>
                    ))}
                    {selected.originalSrc && (
                      <a href={selected.originalSrc} target="_blank" rel="noopener noreferrer">
                        {selected.kind === 'pdf' ? 'Open PDF' : 'View original'} ↗
                      </a>
                    )}
                  </div>
                  <div className="turn-page">
                    <button disabled={!view.index} onClick={() => read(view.index - 1)}>← Previous</button>
                    <span>{view.index + 1} / {files.length}</span>
                    <button disabled={view.index === files.length - 1} onClick={() => read(view.index + 1)}>Next →</button>
                  </div>
                </article>}
            </>}
          </div>
        </div>
      </section>
    )
  },
)
