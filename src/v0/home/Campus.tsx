// キャンパスの季節の写真
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { Section } from './parts'

export function Campus({ seasonPhotos }: Pick<HomePageProps, 'seasonPhotos'>) {
  return (
    <Section id="season" title={HOME.seasonTitle} note={HOME.seasonNote}>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6">
        {seasonPhotos.slice(0, 6).map((p) => (
          <li key={p.src}>
            <figure>
              <div className="aspect-[4/5] overflow-hidden border border-navy bg-pale-navy">
                <img src={p.src} alt={p.caption} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <figcaption className="mt-2 text-pretty text-[14px] leading-relaxed md:text-[15px]">
                {p.caption}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  )
}
