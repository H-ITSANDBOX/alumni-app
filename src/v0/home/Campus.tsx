// キャンパスの季節の写真（いまのキャンパスと昔の写真）
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { Section } from './parts'

function SubTitle({ children, note }: { children: string; note?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-navy pb-2">
      <h3 className="hp-head text-[22px]">{children}</h3>
      {note ? <p className="text-[14px]">{note}</p> : null}
    </div>
  )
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

// v0 と同じく、横4・縦3の枠にそろえて並べる（元の写真もほぼ4:3なので、切れるのは端だけ）
// 出典が全部同じなら小見出しの右に1回だけ出し、違うものがあれば写真ごとに出す
function OldPhotos({ photos }: { photos: HomePageProps['oldPhotos'] }) {
  const sameCredit = photos.every((p) => p.credit === photos[0]?.credit)
  return (
    <div>
      <SubTitle note={sameCredit && photos[0] ? HOME.creditPrefix + photos[0].credit : undefined}>{HOME.oldPhotosTitle}</SubTitle>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6">
        {photos.map((p) => (
          <li key={p.src}>
            <figure>
              <div className="aspect-[4/3] overflow-hidden border border-navy bg-pale-navy">
                <img src={p.src} alt={p.caption} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <figcaption className="mt-2 text-pretty text-[14px] leading-relaxed md:text-[15px]">
                <span className="hp-mono mr-2">{p.decade}</span>
                {p.caption}
                {sameCredit ? null : <span className="mt-1 block text-[14px]">{HOME.creditPrefix}{p.credit}</span>}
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
