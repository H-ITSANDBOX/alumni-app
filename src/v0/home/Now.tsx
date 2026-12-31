// いまの動き
import { HOME } from '../../hp/content'
import { Section } from './parts'

export function Now({ now }: { now: string }) {
  return (
    <Section id="now" title={HOME.nowTitle}>
      <p className="max-w-[42em] text-pretty text-[17px] leading-[1.9] whitespace-pre-line">{now}</p>
    </Section>
  )
}
