// キャンパスの季節の写真（いまのキャンパスと昔の写真）
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { Section } from './parts'

function SubTitle({ children }: { children: string }) {
  return <h3 className="hp-head border-b border-navy pb-2 text-[22px]">{children}</h3>
}

function CurrentPhotos({ photos }: { photos: HomePageProps['seasonPhotos'] }) {
  return (
    <div>
      <SubTitle>{HOME.currentPhotosTitle}</SubTitle>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6">
        {photos.map((p) => (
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
    </div>
  )
}

// 元の写真が小さいので、引き伸ばさず、切り抜きもしない
function OldPhotos({ photos }: { photos: HomePageProps['oldPhotos'] }) {
  return (
    <div>
      <SubTitle>{HOME.oldPhotosTitle}</SubTitle>
      <ul className="mt-6 grid grid-cols-2 items-start gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6">
        {photos.map((p) => (
          <li key={p.src}>
            <figure className="max-w-[360px]">
              <img src={p.src} alt={p.caption} loading="lazy" className="block h-auto max-w-full border border-navy" />
              <figcaption className="mt-2 text-pretty text-[14px] leading-relaxed md:text-[15px]">
                <span className="hp-mono mr-2 font-bold">{p.decade}</span>
                {p.caption}
                <span className="mt-1 block text-[14px]">{HOME.creditPrefix}{p.credit}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  )
}

type CampusProps = Pick<HomePageProps, 'seasonPhotos' | 'oldPhotos'> & {
  show: { seasonPhotos: boolean; oldPhotos: boolean }
}

// 0枚のほうは小見出しごと出さない（出すかは homeSections で決める）
export function Campus({ seasonPhotos, oldPhotos, show }: CampusProps) {
  return (
    <Section id="season" title={HOME.seasonTitle} note={HOME.seasonNote}>
      <div className="flex flex-col gap-14">
        {show.seasonPhotos ? <CurrentPhotos photos={seasonPhotos} /> : null}
        {show.oldPhotos ? <OldPhotos photos={oldPhotos} /> : null}
      </div>
    </Section>
  )
}
