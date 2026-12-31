// 卒業年の掲示板の紹介
import { HOME } from '../../hp/content'
import { LineButton, Section, type Go } from './parts'

export function BoardIntro({ go }: { go: Go }) {
  return (
    <Section id="board" title={HOME.board.title}>
      <p className="max-w-[42em] text-pretty text-[17px] leading-[1.9]">{HOME.board.body}</p>
      <div className="mt-6">
        <LineButton onClick={() => void go('/board')}>
          {HOME.board.button}
          <span aria-hidden="true" className="hp-mono">{'→'}</span>
        </LineButton>
      </div>
    </Section>
  )
}
