import { memo, type PointerEvent } from 'react'
import type { collections } from '../../config/archive'

// Original cover prints. The linework is on paper underneath the translucent leaf.
const marks = Array.from({ length: 35 }, (_, i) => i)
type Collection = (typeof collections)[number]
function Print({ pattern }: { pattern: Collection['cover'] }) {
  return (
    <svg viewBox="0 0 300 240" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4">
      {marks.map(i => {
        switch (pattern) {
          case 'steps':
            return <path key={i} d={`M${12+i*6} 239V${110-i*3}l70 -35v175`} />
          case 'loops':
            return <ellipse key={i} cx={126+i*1.3} cy="120" rx="119" ry="60" transform={`rotate(${i*4} 150 120)`} />
          case 'folds':
            return <rect key={i} x={40+i*1.8} y={16+i*1.8} width={220-i*3.6} height={206-i*3.6} transform={`rotate(${i*2.4} 150 120)`} />
          case 'waves':
            return <path key={i} d={`M0 ${112+4*i}Q64 ${-98+6*i} 144 ${89+4*i}T300 ${-15+5*i}`} />
        }
      })}
    </svg>
  )
}

function reflect(e: PointerEvent<HTMLButtonElement>) {
  const button = e.currentTarget
  const rect = button.getBoundingClientRect()
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
  button.style.setProperty('--rx', (0.5 - y) * 7 + 'deg')
  button.style.setProperty('--ry', (x - 0.5) * 7 + 'deg')
  button.style.setProperty('--light', x * 100 + '%')
  button.style.setProperty('--shine', y * 100 + '%')
}

type Props = {
  group: Collection
  active: boolean
  index: number
  rail: boolean
  reduce: boolean
  onPick: (index: number) => void
}

export const Folder = memo(function Folder({ group, active, index, rail, reduce, onPick }: Props) {
  const count = group.files.length + (group.files.length === 1 ? ' file' : ' files')
  return (
    <button type="button" className="case" data-group={group.id} aria-expanded={active}
      aria-label={group.name + ', ' + count} aria-controls="archive-spread"
      onClick={() => onPick(index)} onPointerMove={rail || reduce ? undefined : reflect}>
      <span className="object" data-flip-id={group.id} aria-hidden="true">
        <span className="binder">
          <span className="case-tab">0{index + 1}</span>
          <span className="paper paper-rear" />
          <span className="paper paper-middle" />
          <span className="paper paper-top"><Print pattern={group.cover} /></span>
          <span className="leaf">
            <span className="case-print">
              <strong>{group.name}</strong>
              <span>{count} <span>↗</span></span>
            </span>
          </span>
          <span className="spine" />
          <svg className="wire" viewBox="0 0 24 86" fill="none" strokeWidth="2.7" strokeLinecap="round">
            <path d="M3 10V72Q3 84 12 84T21 72V10Q21 2 14 2T7 10V67Q7 73 12 73T17 67V20" />
          </svg>
          <span className="clasp">
            <svg viewBox="0 0 65 48" fill="none" strokeWidth="3">
              <path d="M64 3C36 6 33 18 13 15C-2 13 -2 35 13 33C33 30 36 42 64 45" />
            </svg>
          </span>
        </span>
      </span>
      {rail && <span className="rail-name">{group.name}</span>}
    </button>
  )
})
