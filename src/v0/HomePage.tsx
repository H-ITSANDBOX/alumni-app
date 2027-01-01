'use dom'
// v0 で作ったトップページ（会長が v0 で作成、2026-12-26 取り込み）。データはアプリ側（src/app/index.tsx）から受け取る
import { useEffect, useRef, useState } from 'react'
import './global.css'
import { homeSections, showStickyBar } from '../hp/homeSections'
import { COLORS, FONTS, GRID } from '../hp/theme'
import { AiStory } from './home/AiStory'
import { BoardIntro } from './home/BoardIntro'
import { Campus } from './home/Campus'
import { Footer } from './home/Footer'
import { Hero } from './home/Hero'
import { Join } from './home/Join'
import { History } from './home/History'
import { More } from './home/More'
import { Notices } from './home/Notices'
import { Sns } from './home/Sns'
import { Reveal } from './home/motion'
import { StickyBar } from './home/StickyBar'
import type { HomePageProps } from './types'

type Props = HomePageProps & { dom?: import('expo/dom').DOMProps }

const FONT_CSS = `
@import url('${FONTS.cssImport}');
.hp-root {
  font-family: ${FONTS.web};
  background-color: ${COLORS.bg};
  background-image:
    linear-gradient(${GRID.major} 1px, transparent 1px),
    linear-gradient(90deg, ${GRID.major} 1px, transparent 1px),
    linear-gradient(${GRID.minor} 1px, transparent 1px),
    linear-gradient(90deg, ${GRID.minor} 1px, transparent 1px);
  background-size: ${GRID.majorSize}px ${GRID.majorSize}px, ${GRID.majorSize}px ${GRID.majorSize}px, ${GRID.minorSize}px ${GRID.minorSize}px, ${GRID.minorSize}px ${GRID.minorSize}px;
}
.hp-head { font-family: ${FONTS.web}; font-weight: 900; }
.hp-mono { font-family: 'JetBrains Mono', 'Zen Kaku Gothic New', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.hp-hatch {
  background-image: repeating-linear-gradient(135deg, ${COLORS.navy} 0 2px, transparent 2px 7px);
}
.hp-scroll { scrollbar-width: thin; scrollbar-color: ${COLORS.navy} transparent; }
.hp-focus:focus-visible { outline: 3px solid ${COLORS.navy}; outline-offset: 3px; }
@media (prefers-reduced-motion: no-preference) {
  .hp-rise { animation: hp-rise 0.6s cubic-bezier(.2,.7,.2,1) both; }
  @keyframes hp-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  .hp-motion .hp-reveal { opacity: 0; transform: translateY(16px); transition: opacity 0.7s cubic-bezier(.2,.7,.2,1), transform 0.7s cubic-bezier(.2,.7,.2,1); }
  .hp-motion .hp-reveal.is-in { opacity: 1; transform: none; }
}
`

export default function HomePage(props: Props) {
  const {
    siteName,
    intro,
    now,
    aiStory,
    notices,
    timeline,
    heroSlides,
    seasonPhotos,
    timelinePhotos,
    oldPhotos,
    facebookUrl,
    instagramUrl,
    githubUrl,
    signedIn,
    go,
    openUrl,
  } = props

  const heroButtonRef = useRef<HTMLButtonElement>(null)
  const [heroButtonVisible, setHeroButtonVisible] = useState(true)
  // 欄の浮かび上がりは、画面に入ったかを調べられるときだけ使う
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (typeof IntersectionObserver !== 'undefined') rootRef.current?.classList.add('hp-motion')
  }, [])

  useEffect(() => {
    const el = heroButtonRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setHeroButtonVisible(entry.isIntersecting), {
      threshold: 0,
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const show = homeSections(props)
  const stickyBar = showStickyBar(heroButtonVisible, signedIn)

  return (
    <div ref={rootRef} className="hp-root h-dvh overflow-y-auto text-[16px] leading-relaxed text-navy">
      <style>{FONT_CSS}</style>

      <Hero siteName={siteName} heroSlides={heroSlides} go={go} buttonRef={heroButtonRef} />

      <main>
        <div className="mx-auto max-w-[1240px] px-5 py-12 md:px-8 md:py-16">
          <p className="max-w-[42em] text-pretty text-[18px] leading-[1.9] md:text-[20px] whitespace-pre-line">{intro}</p>
          {/* いまの動き（管理画面で直せる）。v0 には欄が無いので、紹介の下に続けて出す */}
          {now ? (
            <p className="mt-6 max-w-[42em] text-pretty text-[17px] leading-[1.9] whitespace-pre-line">{now}</p>
          ) : null}
        </div>

        <Reveal><Join go={go} /></Reveal>
        <Reveal><Notices notices={notices} go={go} /></Reveal>
        <Reveal><BoardIntro go={go} signedIn={signedIn} /></Reveal>
        <Reveal>{show.seasonPhotos || show.oldPhotos ? <Campus seasonPhotos={seasonPhotos} oldPhotos={oldPhotos} show={show} /> : null}</Reveal>
        <Reveal><AiStory aiStory={aiStory} githubUrl={githubUrl} go={go} openUrl={openUrl} /></Reveal>
        <Reveal><Sns facebookUrl={facebookUrl} instagramUrl={show.instagram ? instagramUrl : null} openUrl={openUrl} /></Reveal>
        <Reveal>{show.timeline ? <History timeline={timeline} timelinePhotos={timelinePhotos} /> : null}</Reveal>
        <Reveal><More go={go} /></Reveal>
      </main>

      <Footer siteName={siteName} stickyBar={stickyBar} go={go} />
      {stickyBar ? <StickyBar go={go} /> : null}
    </div>
  )
}
