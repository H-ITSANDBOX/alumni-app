// ネットから同窓会に加わる流れ（流れ図）と、登録すると使えること（今あるものだけ）
import { HOME } from '../../hp/content'
import { FlowArrow, Section, type Go } from './parts'

function FlowNode({ node }: { node: (typeof HOME.joinFlow)[number] }) {
  return (
    <li className="flex flex-col md:flex-1">
      <div
        className={`flex min-h-[112px] flex-col items-center justify-center gap-1 border-2 border-navy bg-white px-6 py-5 text-center ${
          node.shape === 'terminal' ? 'rounded-full' : ''
        }`}
      >
        <span className="hp-head text-[20px] md:text-[22px]">{node.title}</span>
        <span className="text-pretty text-[15px] leading-snug">{node.sub}</span>
      </div>
      <span className="mt-2 block text-center text-[14px]">{node.label}</span>
    </li>
  )
}

// 本文の中の金額だけ、オレンジの地で目立たせる
function UseBody({ body, amount }: { body: string; amount?: string }) {
  if (!amount || !body.includes(amount)) return <>{body}</>
  const [before, after] = body.split(amount)
  return (
    <>
      {before}
      <span className="hp-mono mx-1 bg-orange px-1.5 font-bold text-deep-navy">{amount}</span>
      {after}
    </>
  )
}

export function Join({ go }: { go: Go }) {
  return (
    <Section id="join" title={HOME.joinTitle} note={HOME.joinNote}>
      <p className="max-w-[42em] text-pretty text-[17px] leading-[1.9]">{HOME.joinBody}</p>

      <ol className="mt-10 flex flex-col items-stretch md:flex-row md:items-center">
        {HOME.joinFlow.map((node, i) => [
          i > 0 ? (
            <li key={`arrow-${i}`} aria-hidden="true" className="md:pb-7">
              <FlowArrow />
            </li>
          ) : null,
          <FlowNode key={node.title} node={node} />,
        ])}
      </ol>

      <div className="mt-6 md:mt-2">
        <h3 className="hp-head text-[20px]">{HOME.usesTitle}</h3>
        <ul className="mt-4 flex flex-col border-l-2 border-navy md:grid md:grid-cols-3 md:border-l-0 md:border-t-2">
          {HOME.uses.map((u) => (
            <li key={u.href} className="relative flex md:flex-col">
              <span aria-hidden="true" className="mt-8 h-0.5 w-5 shrink-0 bg-navy md:mx-auto md:mt-0 md:h-5 md:w-0.5" />
              <button
                type="button"
                onClick={() => void go(u.href)}
                className="hp-focus my-2 flex flex-1 flex-col gap-1 border border-navy bg-white px-4 py-4 text-left transition-colors hover:bg-pale-navy md:mx-2 md:my-0"
              >
                <span className="flex items-center justify-between gap-2 text-[18px] font-bold">
                  {u.title}
                  <span aria-hidden="true" className="hp-mono">{'→'}</span>
                </span>
                <span className="text-pretty text-[15px] leading-relaxed">
                  <UseBody body={u.body} amount={u.amount} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}
