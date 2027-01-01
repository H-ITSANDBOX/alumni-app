// 一番上の写真・見出し・登録のボタン（要点の表は置かない）
// 写真は今のキャンパスの大きい写真を6秒ごとに重ねて入れ替える（昔の写真は小さいので入れない）。白い箱は写真の上に重ねたままで、写真はズームしない
import { useState, type Ref } from 'react'
import { HOME } from '../../hp/content'
import { HERO_INTERVAL_MS, shouldAutoPlay } from '../../hp/slides'
import { useAutoAdvance, usePrefersReducedMotion } from './motion'
import type { HomePageProps } from '../types'
import { RegisterButton, type Go } from './parts'


type HeroProps = Pick<HomePageProps, 'siteName' | 'heroSlides'> & { go: Go; buttonRef: Ref<HTMLButtonElement> }

type Slide = HomePageProps['heroSlides'][number]

// 写真は重ねて置き、今の1枚だけを見せる（切り替えは opacity。動きを減らす設定では切り替えの動きも止める）
function SlideImage({ slide, current }: { slide: Slide; current: boolean }) {
  return (
    <img
      src={slide.src}
      alt={current ? slide.caption : ''}
      aria-hidden={!current}
      className={`absolute inset-0 h-full w-full object-cover object-[center_30%] transition-opacity duration-[1200ms] ease-in-out motion-reduce:transition-none ${current ? 'opacity-100' : 'opacity-0'}`}
    />
  )
}

export function Hero({ siteName, heroSlides, go, buttonRef }: HeroProps) {
  const reduced = usePrefersReducedMotion()
  const [paused, setPaused] = useState(false)
  const [index] = useAutoAdvance(heroSlides.length, HERO_INTERVAL_MS, shouldAutoPlay(heroSlides.length, reduced, paused))
  const slide = heroSlides[index] ?? heroSlides[0]
  const canMove = heroSlides.length > 1 && !reduced

  return (
    <header className="relative">
      <div className="relative h-[52svh] min-h-[320px] w-full overflow-hidden bg-navy">
        {heroSlides.map((s, i) => (
          <SlideImage key={s.src} slide={s} current={i === index} />
        ))}
        {canMove ? (
          <div role="group" aria-label={HOME.heroMotionLabel} className="absolute right-3 top-3 md:right-6 md:top-6">
            <button
              type="button"
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
              className="hp-focus min-h-[44px] min-w-[72px] border-2 border-navy bg-white px-4 text-[15px] font-bold"
            >
              {paused ? HOME.motionPlay : HOME.motionPause}
            </button>
          </div>
        ) : null}
      </div>

      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        <div className="hp-rise relative -mt-24 border-2 border-navy bg-white md:-mt-36 md:max-w-[780px]">
          <div className="px-5 pb-6 pt-6 md:px-8 md:pb-8 md:pt-8">
            <p className="text-[16px] font-bold">{siteName}</p>
            <h1 className="hp-head mt-3 text-[28px] min-[360px]:text-[34px] leading-[1.2] sm:text-[44px] md:text-[64px]">
              {HOME.heroTitleLines.map((line) => (
                <span key={line} className="inline-block">{line}</span>
              ))}
            </h1>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
              <RegisterButton
                innerRef={buttonRef}
                onClick={() => void go('/register')}
                label={HOME.heroRegisterButton}
              />
              <button
                type="button"
                onClick={() => void go('/login')}
                className="hp-focus min-h-[44px] self-start text-[16px] font-bold underline underline-offset-4 sm:self-center"
              >
                {HOME.heroLoginLink}
              </button>
            </div>
          </div>
        </div>
        {slide ? <p className="mt-3 text-[14px]">{HOME.heroPhotoPrefix}{slide.caption}</p> : null}
      </div>
    </header>
  )
}
