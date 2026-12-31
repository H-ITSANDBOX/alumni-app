// 学科の50年（写真と年表）
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { Section } from './parts'

function Gantt({ timeline }: { timeline: HomePageProps['timeline'] }) {
  const lanes = 3
  return (
    <div className="hp-scroll -mx-5 overflow-x-auto px-5 pb-4 md:-mx-8 md:px-8" tabIndex={0} aria-label={HOME.historyScrollLabel}>
      <ol className="flex w-max border-l border-navy">
        {timeline.map((t, i) => {
          const lane = i % lanes
          return (
            <li
              key={`${t.year}-${i}`}
              className="flex w-[74vw] max-w-[300px] shrink-0 flex-col border-r border-navy/40 sm:w-[300px]"
            >
              <div className="flex h-11 items-center border-b-2 border-navy px-3">
                <span className="hp-mono text-[18px] font-bold">{t.year}</span>
              </div>
              <div className="relative flex flex-col gap-3 px-3 pb-5 pt-4">
                <div className="flex flex-col gap-2" aria-hidden="true">
                  {Array.from({ length: lanes }).map((_, l) => (
                    <div key={l} className="relative h-4 border-b border-dashed border-navy/25">
                      {l === lane ? (
                        <div className="hp-hatch absolute inset-y-0 left-0 right-6 border-2 border-navy" />
                      ) : null}
                    </div>
                  ))}
                </div>
                <p className="text-pretty text-[16px] font-bold leading-relaxed">{t.event}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function History({ timeline, timelinePhotos }: Pick<HomePageProps, 'timeline' | 'timelinePhotos'>) {
  return (
    <Section id="history" title={HOME.historyTitle} note={HOME.historyNote}>
      {timelinePhotos.length > 0 ? (
        <ul className="mb-6 grid grid-cols-3 gap-3 md:max-w-[720px] md:gap-4">
          {timelinePhotos.map((p) => (
            <li key={p.src}>
              <figure>
                <div className="aspect-[4/3] overflow-hidden border border-navy">
                  <img
                    src={p.src}
                    alt={p.caption}
                    loading="lazy"
                    className="h-full w-full object-cover grayscale"
                  />
                </div>
                <figcaption className="mt-1 text-[14px] leading-snug">{p.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      ) : null}
      <Gantt timeline={timeline} />
    </Section>
  )
}
