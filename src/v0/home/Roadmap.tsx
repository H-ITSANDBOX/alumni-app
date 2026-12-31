// これからの道のり。まだできないこと（これから）は破線の枠にし、枠の下の札で今できることと分ける
import { HOME } from '../../hp/content'
import { FlowArrow } from './parts'

export function Roadmap() {
  return (
    <div className="mt-10">
      <h3 className="hp-head text-[20px]">{HOME.roadmapTitle}</h3>
      <ol className="mt-4 flex flex-col items-stretch md:flex-row md:items-stretch">
        {HOME.roadmap.map((r, i) => {
          const planned = r.when === HOME.roadmapPlanned
          return (
            <li key={r.title} className="flex flex-col md:flex-1 md:flex-row md:items-center">
              {i > 0 ? <FlowArrow /> : null}
              <div className="flex flex-1 flex-col">
                <div
                  className={`flex flex-1 flex-col gap-2 border-2 border-navy bg-white px-5 py-5 ${
                    planned ? 'border-dashed' : ''
                  }`}
                >
                  <span className="hp-head text-[20px] md:text-[22px]">{r.title}</span>
                  <span className="text-pretty text-[15px] leading-relaxed">{r.body}</span>
                </div>
                <span className="mt-2 text-[14px]">{r.label}</span>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-[14px] leading-relaxed">{HOME.roadmapLegend}</p>
    </div>
  )
}
