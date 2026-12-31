// そのほかの入口
import { HOME } from '../../hp/content'
import { Section, type Go } from './parts'

export function More({ go }: { go: Go }) {
  return (
    <Section id="more" title={HOME.moreTitle}>
      <ul className="grid border-t border-navy md:grid-cols-2">
        {HOME.moreLinks.map((l, i) => (
          <li
            key={l.href + l.label}
            className={`border-b border-navy ${i % 2 === 0 ? 'md:border-r' : ''}`}
          >
            <button
              type="button"
              onClick={() => void go(l.href)}
              className="hp-focus flex min-h-[60px] w-full items-center justify-between px-1 text-left text-[17px] font-bold transition-colors hover:bg-pale-navy md:px-4"
            >
              {l.label}
              <span aria-hidden="true" className="hp-mono">{'→'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  )
}
