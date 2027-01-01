// キャンパスの季節の写真（いまのキャンパスと昔の写真）
import { useEffect, useRef, useState } from 'react'
import { HOME } from '../../hp/content'
import { STRIP_INTERVAL_MS, nextIndex, shouldAutoPlay } from '../../hp/slides'
import { useAutoAdvance, usePrefersReducedMotion } from './motion'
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

// 横に流れる帯（2027-01-01 会長の希望）。4秒ごとに1枚ずつ送り、指・ボタンでも送れる。人が触ったら自動送りをやめる
// 写真は幅約350ピクセルなので、引き伸ばさない幅（スマホ280・PC320）で横4・縦3の枠に置く
// 出典が全部同じなら小見出しの右に1回だけ出し、違うものがあれば写真ごとに出す
const CONTROL = 'hp-focus min-h-[44px] min-w-[72px] border-2 border-navy bg-white px-4 text-[15px] font-bold transition-colors hover:bg-pale-navy'

function OldPhotos({ photos }: { photos: HomePageProps['oldPhotos'] }) {
  const sameCredit = photos.every((p) => p.credit === photos[0]?.credit)
  const reduced = usePrefersReducedMotion()
  const [paused, setPaused] = useState(false)
  const [index, setIndex] = useAutoAdvance(photos.length, STRIP_INTERVAL_MS, shouldAutoPlay(photos.length, reduced, paused))
  const listRef = useRef<HTMLUListElement>(null)
  const canMove = photos.length > 1 && !reduced

  useEffect(() => {
    const list = listRef.current
    const item = list?.children[index] as HTMLElement | undefined
    const first = list?.children[0] as HTMLElement | undefined
    if (!list || !item || !first) return
    list.scrollTo({ left: item.offsetLeft - first.offsetLeft, behavior: reduced ? 'auto' : 'smooth' })
  }, [index, reduced])

  // 今いちばん左に見えている写真の番号（指で送ったあとも、そこから前へ・次へ）
  const shownIndex = () => {
    const list = listRef.current
    const first = list?.children[0] as HTMLElement | undefined
    if (!list || !first) return index
    const lefts = Array.from(list.children).map((el) => (el as HTMLElement).offsetLeft - first.offsetLeft)
    let best = 0
    lefts.forEach((left, i) => {
      if (Math.abs(left - list.scrollLeft) < Math.abs(lefts[best] - list.scrollLeft)) best = i
    })
    return best
  }
  const stop = () => setPaused(true)
  const step = (dir: 1 | -1) => {
    stop()
    const now = shownIndex()
    setIndex(dir === 1 ? nextIndex(now, photos.length) : (now - 1 + photos.length) % photos.length)
  }

  return (
    <div>
      <SubTitle note={sameCredit && photos[0] ? HOME.creditPrefix + photos[0].credit : undefined}>{HOME.oldPhotosTitle}</SubTitle>
      <ul
        ref={listRef}
        onPointerDown={stop}
        onFocus={stop}
        onWheel={(e) => {
          if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop()
        }}
        className="hp-scroll relative mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 md:gap-6"
      >
        {photos.map((p) => (
          <li key={p.src} className="w-[280px] shrink-0 snap-start md:w-[320px]">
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
      {photos.length > 1 ? (
        <div role="group" aria-label={HOME.stripMotionLabel} className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={() => step(-1)} className={CONTROL}>
            {HOME.stripPrev}
          </button>
          <button type="button" onClick={() => step(1)} className={CONTROL}>
            {HOME.stripNext}
          </button>
          {canMove ? (
            <button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)} className={CONTROL}>
              {paused ? HOME.motionPlay : HOME.motionPause}
            </button>
          ) : null}
        </div>
      ) : null}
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
