// 登録すると使えること（今あるものだけ）
import { HOME } from '../../hp/content'
import { Section, type Go } from './parts'

export function Uses({ go }: { go: Go }) {
  return (
    <Section id="uses" title={HOME.usesTitle}>
      <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
        {HOME.uses.map((u) => (
          <li key={u.href} className="flex">
            <button
              type="button"
              onClick={() => void go(u.href)}
              className="hp-focus flex min-h-[96px] w-full flex-col items-start gap-2 border-2 border-navy bg-white px-5 py-5 text-left transition-colors hover:bg-pale-navy"
            >
              <span className="hp-head text-[20px] md:text-[22px]">{u.title}</span>
              <span className="text-pretty text-[16px] leading-relaxed">{u.body}</span>
              <span aria-hidden="true" className="hp-mono mt-auto self-end text-[18px]">{'→'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  )
}
