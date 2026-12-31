// 掲示板の紹介。誰でも見られるページ（破線）と、会員だけの掲示板（実線）を図で分ける
import { HOME } from '../../hp/content'
import { FlowArrow, LineButton, Section, type Go } from './parts'

function Box({ title, sub, dashed }: { title: string; sub: string; dashed: boolean }) {
  return (
    <div className={`flex flex-1 flex-col gap-2 border-2 border-navy bg-white px-5 py-5 ${dashed ? 'border-dashed' : ''}`}>
      <span className="hp-head text-[20px]">{title}</span>
      <span className="text-pretty text-[15px] leading-relaxed">{sub}</span>
    </div>
  )
}

export function BoardIntro({ go, signedIn }: { go: Go; signedIn: boolean }) {
  const { open, members } = HOME.board.diagram
  return (
    <Section id="board" title={HOME.board.title} note={HOME.board.note}>
      <p className="max-w-[42em] text-pretty text-[17px] leading-[1.9]">{HOME.board.body}</p>

      <div className="mt-8 flex flex-col items-stretch md:flex-row md:items-center">
        <Box title={open.title} sub={open.sub} dashed />
        <FlowArrow />
        <Box title={members.title} sub={members.sub} dashed={false} />
      </div>
      <p className="mt-3 text-[14px] leading-relaxed">{HOME.board.legend}</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {signedIn ? null : (
          <LineButton filled onClick={() => void go('/register')}>
            {HOME.board.registerButton}
          </LineButton>
        )}
        <LineButton onClick={() => void go('/board')}>
          {HOME.board.button}
          <span aria-hidden="true" className="hp-mono">{'→'}</span>
        </LineButton>
      </div>
    </Section>
  )
}
