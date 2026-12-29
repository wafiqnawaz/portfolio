import { FACTS, SUBJECT } from '../../config/content'
import portrait from '../../assets/portrait-review.webp'

export function SubjectBriefing() {
  return (
    <div data-subject-content>
      <h2 data-sub-mask>{SUBJECT.name}</h2>
      <p data-sub-reveal>{SUBJECT.intro}</p>
      <dl>
        {FACTS.map((f) => (
          <div key={f.id} data-sub-reveal>
            <dt>{f.label}</dt>
            <dd>
              {f.value}
              {f.id === 'education' ? ', Bengaluru' : ''}
            </dd>
          </div>
        ))}
      </dl>
      <img
        data-sub-portrait
        data-source={portrait}
        width="1130"
        height="1383"
        alt="Wafiq in a slate blazer"
      />
    </div>
  )
}
