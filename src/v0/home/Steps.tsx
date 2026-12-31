// 参加の3ステップ（流れ図）
import { HOME } from '../../hp/content'
import { COLORS } from '../../hp/theme'
import { Section, type Go } from './parts'

const NAVY = COLORS.navy

function FlowArrow() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center py-1 md:px-1 md:py-0">
      <svg width="24" height="40" viewBox="0 0 24 40" className="md:hidden">
        <line x1="12" y1="0" x2="12" y2="30" stroke={NAVY} strokeWidth="2" />
        <polygon points="5,28 19,28 12,40" fill={NAVY} />
      </svg>
      <svg width="56" height="24" viewBox="0 0 56 24" className="hidden md:block">
        <line x1="0" y1="12" x2="44" y2="12" stroke={NAVY} strokeWidth="2" />
        <polygon points="42,5 42,19 56,12" fill={NAVY} />
      </svg>
    </div>
  )
}

function Flowchart({ go }: { go: Go }) {
  const [register, want, gather] = HOME.steps
  return (
    <div>
      <ol className="flex flex-col items-stretch md:flex-row md:items-center">
        <li className="flex flex-col md:flex-1">
          <button
            type="button"
            onClick={() => void go('/register')}
            className="hp-focus flex min-h-[96px] items-center justify-center rounded-full border-2 border-navy bg-white px-6 py-5 text-center transition-colors hover:bg-pale-navy"
          >
            <span className="hp-head text-[20px] md:text-[22px]">{register.title}</span>
          </button>
        </li>
        <li aria-hidden="true">
          <FlowArrow />
        </li>
        <li className="flex flex-col md:flex-1">
          <div className="flex min-h-[96px] border-2 border-navy bg-white">
            <div className="w-3 shrink-0 border-r-2 border-navy" aria-hidden="true" />
            <div className="flex flex-1 items-center justify-center px-4 py-5 text-center">
              <span className="hp-head text-pretty text-[20px] leading-snug md:text-[22px]">
                {want.title}
              </span>
            </div>
            <div className="w-3 shrink-0 border-l-2 border-navy" aria-hidden="true" />
          </div>
        </li>
        <li aria-hidden="true">
          <FlowArrow />
        </li>
        <li className="flex flex-col md:flex-1">
          <button
            type="button"
            onClick={() => void go('/subsidy')}
            className="hp-focus group flex min-h-[96px] flex-col items-center justify-center gap-2 border-2 border-navy bg-white px-4 py-4 text-center transition-colors hover:bg-pale-navy"
          >
            <span className="hp-head text-[20px] md:text-[22px]">{gather.title}</span>
            <span className="flex flex-wrap items-center justify-center gap-2">
              <span className="hp-mono bg-orange px-2 py-0.5 text-[20px] font-bold text-deep-navy md:text-[22px]">
                {gather.amount}
              </span>
              <span className="hp-head text-[20px] md:text-[22px]">{gather.amountSuffix}</span>
            </span>
            <span className="text-[14px] underline underline-offset-4">{gather.more}</span>
          </button>
        </li>
      </ol>
    </div>
  )
}

export function Steps({ go }: { go: Go }) {
  return (
    <Section id="steps" title={HOME.stepsTitle} note={HOME.stepsNote}>
      <Flowchart go={go} />
    </Section>
  )
}
