// 一番上の写真・見出し・要点の表
import type { Ref } from 'react'
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { RegisterButton, type Go } from './parts'

// 要点の表の4つのます目の罫線（スマホは2列、PC は4列）
const FACT_CELLS = [
  'border-r border-navy px-3 py-2',
  'border-navy px-3 py-2 md:border-r',
  'border-r border-t border-navy px-3 py-2 md:border-t-0',
  'border-t border-navy px-3 py-2 md:border-t-0',
]

type HeroProps = Pick<HomePageProps, 'siteName' | 'heroPhoto'> & { go: Go; buttonRef: Ref<HTMLButtonElement> }

export function Hero({ siteName, heroPhoto, go, buttonRef }: HeroProps) {
  return (
    <header className="relative">
      <div className="relative h-[52svh] min-h-[320px] w-full overflow-hidden bg-navy">
        {heroPhoto ? (
          <img
            src={heroPhoto.src}
            alt={heroPhoto.caption}
            className="h-full w-full object-cover object-[center_30%]"
          />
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
          <dl className="grid grid-cols-2 border-t-2 border-navy text-[14px] md:grid-cols-4">
            {HOME.heroFacts.map((fact, i) => (
              <div key={fact.label} className={FACT_CELLS[i]}>
                <dt className="font-bold">{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {heroPhoto ? (
          <p className="mt-3 text-[14px]">{HOME.heroPhotoPrefix}{heroPhoto.caption}</p>
        ) : null}
      </div>
    </header>
  )
}
