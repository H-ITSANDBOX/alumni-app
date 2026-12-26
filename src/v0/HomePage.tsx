'use dom'
// v0 で作ったトップページ（会長が v0 で作成、2026-12-26 取り込み）。データはアプリ側（src/app/index.tsx）から受け取る
import { useEffect, useRef, useState, type ReactNode } from 'react'
import './global.css'
import type { HomePageProps } from './types'

type Props = HomePageProps & { dom?: import('expo/dom').DOMProps }

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700;900&display=swap');
.hp-root {
  font-family: 'Zen Kaku Gothic New', sans-serif;
  background-color: #FFFFFF;
  background-image:
    linear-gradient(rgba(31,58,147,0.09) 1px, transparent 1px),
    linear-gradient(90deg, rgba(31,58,147,0.09) 1px, transparent 1px),
    linear-gradient(rgba(31,58,147,0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(31,58,147,0.04) 1px, transparent 1px);
  background-size: 120px 120px, 120px 120px, 24px 24px, 24px 24px;
}
.hp-head { font-family: 'Zen Kaku Gothic New', sans-serif; font-weight: 900; }
.hp-mono { font-family: 'JetBrains Mono', 'Zen Kaku Gothic New', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.hp-hatch {
  background-image: repeating-linear-gradient(135deg, #1F3A93 0 2px, transparent 2px 7px);
}
.hp-scroll { scrollbar-width: thin; scrollbar-color: #1F3A93 transparent; }
.hp-focus:focus-visible { outline: 3px solid #1F3A93; outline-offset: 3px; }
@media (prefers-reduced-motion: no-preference) {
  .hp-rise { animation: hp-rise 0.6s cubic-bezier(.2,.7,.2,1) both; }
  @keyframes hp-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
}
`

const NAVY = '#1F3A93'

function DimensionLine() {
  return (
    <div className="relative mt-3 h-3" aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 h-px bg-[#1F3A93]" />
      <div className="absolute inset-y-0 left-0 w-px bg-[#1F3A93]" />
      <div className="absolute inset-y-0 right-0 w-px bg-[#1F3A93]" />
    </div>
  )
}

function Section({
  id,
  title,
  note,
  children,
}: {
  id: string
  title: string
  note?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="border-t border-[#1F3A93] py-12 md:py-16">
      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between md:gap-6">
          <h2 id={id} className="hp-head text-pretty text-[28px] leading-tight md:text-[36px]">
            {title}
          </h2>
          {note ? <p className="text-[14px] leading-relaxed">{note}</p> : null}
        </div>
        <DimensionLine />
        <div className="mt-8">{children}</div>
      </div>
    </section>
  )
}

function RegisterButton({
  onClick,
  label,
  innerRef,
  compact = false,
}: {
  onClick: () => void
  label: string
  innerRef?: React.Ref<HTMLButtonElement>
  compact?: boolean
}) {
  return (
    <button
      ref={innerRef}
      type="button"
      onClick={onClick}
      className={`hp-focus hp-head inline-flex min-h-[48px] items-center justify-center gap-3 border-2 border-[#1F3A93] bg-[#F39800] text-[#14254F] transition-transform active:translate-y-px ${
        compact ? 'px-5 text-[16px]' : 'px-7 text-[18px] md:text-[20px]'
      }`}
    >
      {label}
      <span aria-hidden="true" className="hp-mono text-[18px]">
        {'→'}
      </span>
    </button>
  )
}

function LineButton({
  onClick,
  children,
  filled = false,
}: {
  onClick: () => void
  children: ReactNode
  filled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`hp-focus inline-flex min-h-[48px] items-center justify-center gap-3 border-2 border-[#1F3A93] px-6 text-[16px] font-bold transition-colors ${
        filled
          ? 'bg-[#1F3A93] text-[#FFFFFF] hover:bg-[#14254F]'
          : 'bg-[#FFFFFF] text-[#1F3A93] hover:bg-[#EEF1F9]'
      }`}
    >
      {children}
    </button>
  )
}

function FlowArrow() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center py-1 md:px-1 md:py-0">
      <svg width="24" height="40" viewBox="0 0 24 40" className="md:hidden">
        <line x1="12" y1="0" x2="12" y2="30" stroke={NAVY} strokeWidth="2" />
        <polygon points="5,28 19,28 12,40" fill={NAVY} />
      </svg>
      <svg width="56" height="24" viewBox="0 0 56 24" className="hidden md:block">
        <line x1="0" y1="12" x2="44" y2="12" stroke={NAVY} strokeWidth="2" />
        <polygon points="42,5 42,19 56,12" fill={NAVY} />
      </svg>
    </div>
  )
}

function ShapeLabel({ children }: { children: ReactNode }) {
  return <span className="mt-2 block text-center text-[14px]">{children}</span>
}

function Flowchart({ go }: { go: (path: string) => Promise<void> }) {
  return (
    <div>
      <ol className="flex flex-col items-stretch md:flex-row md:items-center">
        <li className="flex flex-col md:flex-1">
          <div className="flex min-h-[96px] items-center justify-center rounded-full border-2 border-[#1F3A93] bg-[#FFFFFF] px-6 py-5 text-center">
            <span className="hp-head text-[20px] md:text-[22px]">登録する</span>
          </div>
          <ShapeLabel>端子：はじまり</ShapeLabel>
        </li>
        <li aria-hidden="true" className="md:pb-7">
          <FlowArrow />
        </li>
        <li className="flex flex-col md:flex-1">
          <div className="flex min-h-[96px] border-2 border-[#1F3A93] bg-[#FFFFFF]">
            <div className="w-3 shrink-0 border-r-2 border-[#1F3A93]" aria-hidden="true" />
            <div className="flex flex-1 items-center justify-center px-4 py-5 text-center">
              <span className="hp-head text-pretty text-[20px] leading-snug md:text-[22px]">
                「やりたい」を押す・言い出す
              </span>
            </div>
            <div className="w-3 shrink-0 border-l-2 border-[#1F3A93]" aria-hidden="true" />
          </div>
          <ShapeLabel>定義済み処理：声を上げる</ShapeLabel>
        </li>
        <li aria-hidden="true" className="md:pb-7">
          <FlowArrow />
        </li>
        <li className="flex flex-col md:flex-1">
          <button
            type="button"
            onClick={() => void go('/subsidy')}
            className="hp-focus group flex min-h-[96px] flex-col items-center justify-center gap-2 border-2 border-[#1F3A93] bg-[#FFFFFF] px-4 py-4 text-center transition-colors hover:bg-[#EEF1F9]"
          >
            <span className="hp-head text-[20px] md:text-[22px]">集まって</span>
            <span className="flex flex-wrap items-center justify-center gap-2">
              <span className="hp-mono bg-[#F39800] px-2 py-0.5 text-[20px] font-bold text-[#14254F] md:text-[22px]">
                1人1,000円
              </span>
              <span className="hp-head text-[20px] md:text-[22px]">の補助</span>
            </span>
            <span className="text-[14px] underline underline-offset-4">補助の詳しい条件を見る</span>
          </button>
          <ShapeLabel>処理：集まりの開催</ShapeLabel>
        </li>
      </ol>
    </div>
  )
}

function ControlChart() {
  const pts = [62, 66, 64, 67, 65, 63, 66, 64, 58, 50, 41, 34, 28]
  const w = 520
  const h = 160
  const step = (w - 40) / (pts.length - 1)
  const path = pts.map((y, i) => `${20 + i * step},${y + 20}`).join(' ')
  return (
    <figure className="w-full">
      <svg
        viewBox={`0 0 ${w} ${h + 20}`}
        role="img"
        aria-label="同窓会の動きを表す管理図。長く横ばいだった線が、最近になって上向きに動き出している"
        className="h-auto w-full"
      >
        <line x1="20" y1="30" x2={w - 20} y2="30" stroke={NAVY} strokeWidth="1" strokeDasharray="6 4" />
        <line x1="20" y1="84" x2={w - 20} y2="84" stroke={NAVY} strokeWidth="1" />
        <line x1="20" y1="138" x2={w - 20} y2="138" stroke={NAVY} strokeWidth="1" strokeDasharray="6 4" />
        <text x={w - 20} y="24" textAnchor="end" className="hp-mono" fontSize="13" fill={NAVY}>UCL</text>
        <text x={w - 20} y="78" textAnchor="end" className="hp-mono" fontSize="13" fill={NAVY}>CL</text>
        <text x={w - 20} y="156" textAnchor="end" className="hp-mono" fontSize="13" fill={NAVY}>LCL</text>
        <polyline points={path} fill="none" stroke={NAVY} strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map((y, i) => (
          <rect
            key={i}
            x={20 + i * step - 4}
            y={y + 20 - 4}
            width="8"
            height="8"
            fill={i >= pts.length - 4 ? NAVY : '#FFFFFF'}
            stroke={NAVY}
            strokeWidth="2"
          />
        ))}
      </svg>
      <figcaption className="mt-2 text-[14px] leading-relaxed">
        管理図：長い横ばいのあと、点が上へ動き出した
      </figcaption>
    </figure>
  )
}

function Notices({
  notices,
  go,
}: {
  notices: HomePageProps['notices']
  go: (path: string) => Promise<void>
}) {
  if (notices === 'loading') {
    return (
      <div aria-busy="true" aria-live="polite">
        <p className="sr-only">お知らせを読み込み中です</p>
        <ul className="border-y border-[#1F3A93]">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex min-h-[64px] items-center gap-6 border-b border-[#1F3A93]/30 last:border-b-0">
              <span className="h-4 w-24 animate-pulse bg-[#1F3A93]/15" />
              <span className="h-4 flex-1 animate-pulse bg-[#1F3A93]/10" />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[14px]" aria-hidden="true">読み込み中です…</p>
      </div>
    )
  }

  if (notices === 'error') {
    return (
      <div role="status" className="border-2 border-dashed border-[#1F3A93] px-5 py-6">
        <p className="font-bold">お知らせを読み込めませんでした。</p>
        <p className="mt-1 text-[16px] leading-relaxed">
          通信の具合かもしれません。少し時間をおいて、もう一度開いてください。
        </p>
      </div>
    )
  }

  // 並べ替えはアプリ側で済んでいる（日付が「2026年12月5日」の形で、文字の並べ替えでは順がずれるため）
  const latest = notices.slice(0, 3)

  if (latest.length === 0) {
    return <p className="border-y border-[#1F3A93] py-6">まだお知らせはありません。</p>
  }

  return (
    <ul className="border-y border-[#1F3A93]">
      {latest.map((n) => (
        <li key={n.id} className="border-b border-[#1F3A93]/30 last:border-b-0">
          <button
            type="button"
            onClick={() => void go('/notices/' + n.id)}
            className="hp-focus flex min-h-[64px] w-full flex-col items-start gap-1 py-4 text-left transition-colors hover:bg-[#EEF1F9] md:flex-row md:items-center md:gap-8 md:px-3"
          >
            <span className="hp-mono shrink-0 text-[15px] md:w-32">{n.date}</span>
            <span className="text-pretty text-[17px] font-bold leading-snug">{n.title}</span>
            <span aria-hidden="true" className="hp-mono ml-auto hidden text-[18px] md:inline">
              {'→'}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Gantt({ timeline }: { timeline: HomePageProps['timeline'] }) {
  const lanes = 3
  return (
    <div className="hp-scroll -mx-5 overflow-x-auto px-5 pb-4 md:-mx-8 md:px-8" tabIndex={0} aria-label="学科の年表。横に動かして読めます">
      <ol className="flex w-max border-l border-[#1F3A93]">
        {timeline.map((t, i) => {
          const lane = i % lanes
          return (
            <li
              key={`${t.year}-${i}`}
              className="flex w-[74vw] max-w-[300px] shrink-0 flex-col border-r border-[#1F3A93]/40 sm:w-[300px]"
            >
              <div className="flex h-11 items-center border-b-2 border-[#1F3A93] px-3">
                <span className="hp-mono text-[18px] font-bold">{t.year}</span>
              </div>
              <div className="relative flex flex-col gap-3 px-3 pb-5 pt-4">
                <div className="flex flex-col gap-2" aria-hidden="true">
                  {Array.from({ length: lanes }).map((_, l) => (
                    <div key={l} className="relative h-4 border-b border-dashed border-[#1F3A93]/25">
                      {l === lane ? (
                        <div className="hp-hatch absolute inset-y-0 left-0 right-6 border-2 border-[#1F3A93]" />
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

export default function HomePage(props: Props) {
  const {
    siteName,
    intro,
    now,
    aiStory,
    notices,
    timeline,
    heroPhoto,
    seasonPhotos,
    timelinePhotos,
    facebookUrl,
    instagramUrl,
    githubUrl,
    signedIn,
    go,
    openUrl,
  } = props

  const heroButtonRef = useRef<HTMLButtonElement>(null)
  const [heroButtonVisible, setHeroButtonVisible] = useState(true)

  useEffect(() => {
    const el = heroButtonRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setHeroButtonVisible(entry.isIntersecting), {
      threshold: 0,
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const showStickyBar = !signedIn && !heroButtonVisible

  return (
    <div className="hp-root min-h-screen text-[16px] leading-relaxed text-[#1F3A93]">
      <style>{FONT_CSS}</style>

      <header className="relative">
        <div className="relative h-[52svh] min-h-[320px] w-full overflow-hidden bg-[#1F3A93]">
          {heroPhoto ? (
            <img
              src={heroPhoto.src}
              alt={heroPhoto.caption}
              className="h-full w-full object-cover object-[center_78%]"
            />
          ) : null}
        </div>

        <div className="mx-auto max-w-[1240px] px-5 md:px-8">
          <div className="hp-rise relative -mt-24 border-2 border-[#1F3A93] bg-[#FFFFFF] md:-mt-36 md:max-w-[780px]">
            <div className="px-5 pb-6 pt-6 md:px-8 md:pb-8 md:pt-8">
              <p className="text-[16px] font-bold">{siteName}</p>
              <h1 className="hp-head mt-3 text-[28px] min-[360px]:text-[34px] leading-[1.2] sm:text-[44px] md:text-[64px]">
                <span className="inline-block">おかえり、</span>
                <span className="inline-block">経営工学の仲間へ</span>
              </h1>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                <RegisterButton
                  innerRef={heroButtonRef}
                  onClick={() => void go('/register')}
                  label="無料・1分で登録"
                />
                <button
                  type="button"
                  onClick={() => void go('/login')}
                  className="hp-focus min-h-[44px] self-start text-[16px] font-bold underline underline-offset-4 sm:self-center"
                >
                  登録済みの方はログイン
                </button>
              </div>
            </div>
            <dl className="grid grid-cols-2 border-t-2 border-[#1F3A93] text-[14px] md:grid-cols-4">
              <div className="border-r border-[#1F3A93] px-3 py-2">
                <dt className="font-bold">名称</dt>
                <dd>同窓会 再始動</dd>
              </div>
              <div className="border-[#1F3A93] px-3 py-2 md:border-r">
                <dt className="font-bold">対象</dt>
                <dd>全卒業生・在学生</dd>
              </div>
              <div className="border-r border-t border-[#1F3A93] px-3 py-2 md:border-t-0">
                <dt className="font-bold">会費</dt>
                <dd>無料</dd>
              </div>
              <div className="border-t border-[#1F3A93] px-3 py-2 md:border-t-0">
                <dt className="font-bold">改訂</dt>
                <dd className="hp-mono">2026</dd>
              </div>
            </dl>
          </div>
          {heroPhoto ? (
            <p className="mt-3 text-[14px]">写真：{heroPhoto.caption}</p>
          ) : null}
        </div>
      </header>

      <main>
        <div className="mx-auto max-w-[1240px] px-5 py-12 md:px-8 md:py-16">
          <p className="max-w-[42em] text-pretty text-[18px] leading-[1.9] md:text-[20px]">{intro}</p>
        </div>

        <Section id="steps" title="参加は3ステップ" note="流れ図で読む、参加のしかた">
          <Flowchart go={go} />
        </Section>

        <Section id="now" title="いまの動き">
          <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
            <p className="max-w-[42em] text-pretty text-[17px] leading-[1.9]">{now}</p>
            <ControlChart />
          </div>
        </Section>

        <Section id="notices" title="新しいお知らせ">
          <Notices notices={notices} go={go} />
          <div className="mt-6">
            <LineButton onClick={() => void go('/notices')}>
              お知らせの一覧へ
              <span aria-hidden="true" className="hp-mono">{'→'}</span>
            </LineButton>
          </div>
        </Section>

        {seasonPhotos.length > 0 ? (
          <Section id="season" title="キャンパスの季節" note="小金井の正門、なじみの店、同窓会の旗">
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6">
              {seasonPhotos.slice(0, 6).map((p) => (
                <li key={p.src}>
                  <figure>
                    <div className="aspect-[4/5] overflow-hidden border border-[#1F3A93] bg-[#EEF1F9]">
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
        ) : null}

        <Section id="ai" title="AIと一緒に作る同窓会">
          <p className="max-w-[42em] text-pretty text-[17px] leading-[1.9]">{aiStory}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LineButton filled onClick={() => void go('/join')}>
              仲間になる（学生も歓迎）
            </LineButton>
            <LineButton onClick={() => void openUrl(githubUrl)}>コードを見る（GitHub）</LineButton>
          </div>
        </Section>

        <Section id="sns" title="SNS でつながる">
          <div className="flex flex-col gap-3 sm:flex-row">
            <LineButton onClick={() => void openUrl(facebookUrl)}>Facebook を開く</LineButton>
            {instagramUrl ? (
              <LineButton onClick={() => void openUrl(instagramUrl)}>Instagram を開く</LineButton>
            ) : null}
          </div>
        </Section>

        {timeline.length > 0 ? (
          <Section id="history" title="学科の50年" note="横に動かして読めます">
            {timelinePhotos.length > 0 ? (
              <ul className="mb-6 grid grid-cols-3 gap-3 md:max-w-[720px] md:gap-4">
                {timelinePhotos.map((p) => (
                  <li key={p.src}>
                    <figure>
                      <div className="aspect-[4/3] overflow-hidden border border-[#1F3A93]">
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
        ) : null}

        <Section id="more" title="そのほか">
          <ul className="grid border-t border-[#1F3A93] md:grid-cols-2">
            {[
              { label: '同窓会について', path: '/about' },
              { label: '集まりへの補助', path: '/subsidy' },
              { label: 'ログイン', path: '/login' },
              { label: 'スマホのホーム画面に置く', path: '/install' },
            ].map((l, i) => (
              <li
                key={l.path + l.label}
                className={`border-b border-[#1F3A93] ${i % 2 === 0 ? 'md:border-r' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => void go(l.path)}
                  className="hp-focus flex min-h-[60px] w-full items-center justify-between px-1 text-left text-[17px] font-bold transition-colors hover:bg-[#EEF1F9] md:px-4"
                >
                  {l.label}
                  <span aria-hidden="true" className="hp-mono">{'→'}</span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      </main>

      <footer className={`bg-[#1F3A93] text-[#FFFFFF] ${showStickyBar ? 'pb-24' : ''}`}>
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-8">
          <p className="hp-head text-[18px]">{siteName}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <button
                type="button"
                onClick={() => void go('/contact')}
                className="min-h-[44px] text-[16px] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                問い合わせ
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => void go('/privacy')}
                className="min-h-[44px] text-[16px] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                個人情報の扱い
              </button>
            </li>
          </ul>
        </div>
      </footer>

      {showStickyBar ? (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-[#1F3A93] bg-[#FFFFFF]">
          <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-2 md:px-8">
            <p className="text-[14px] font-bold leading-snug md:text-[16px]">無料・1分で終わります</p>
            <RegisterButton compact onClick={() => void go('/register')} label="登録する" />
          </div>
        </div>
      ) : null}
    </div>
  )
}
