// これからの道のり。まだできないこと（これから）は、破線の枠と札で今できることと分ける
import { HOME } from '../../hp/content'
import { FlowArrow } from './parts'

export function Roadmap() {
  return (
    <div className="mt-10">
      <h3 className="hp-head text-[22px]">{HOME.roadmapTitle}</h3>
      <ol className="mt-4 flex flex-col items-stretch md:flex-row">
        {HOME.roadmap.map((r, i) => {
          const planned = r.when === HOME.roadmapPlanned
          return (
            <li key={r.title} className="flex flex-col md:flex-1 md:flex-row md:items-stretch">
              {i > 0 ? <FlowArrow /> : null}
              <div
                className={`flex flex-1 flex-col items-start gap-2 border-2 border-navy bg-white px-5 py-5 ${
                  planned ? 'border-dashed' : ''
                }`}
              >
                <span
                  className={`border border-navy px-2 text-[14px] font-bold ${
                    planned ? 'border-dashed' : 'bg-navy text-white'
                  }`}
                >
                  {r.when}
                </span>
                <span className="hp-head text-[20px] md:text-[22px]">{r.title}</span>
                <span className="text-pretty text-[16px] leading-relaxed">{r.body}</span>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
