// トップの欄で共通に使う小部品
import type { ReactNode, Ref } from 'react'
import { COLORS } from '../../hp/theme'

export type Go = (path: string) => Promise<void>

function DimensionLine() {
  return (
    <div className="relative mt-3 h-3" aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 h-px bg-navy" />
      <div className="absolute inset-y-0 left-0 w-px bg-navy" />
      <div className="absolute inset-y-0 right-0 w-px bg-navy" />
    </div>
  )
}

// 流れ図の矢印（スマホは下向き、PC は右向き）
export function FlowArrow() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center py-1 md:px-1 md:py-0">
      <svg width="24" height="40" viewBox="0 0 24 40" className="md:hidden">
        <line x1="12" y1="0" x2="12" y2="30" stroke={COLORS.navy} strokeWidth="2" />
        <polygon points="5,28 19,28 12,40" fill={COLORS.navy} />
      </svg>
      <svg width="56" height="24" viewBox="0 0 56 24" className="hidden md:block">
        <line x1="0" y1="12" x2="44" y2="12" stroke={COLORS.navy} strokeWidth="2" />
        <polygon points="42,5 42,19 56,12" fill={COLORS.navy} />
      </svg>
    </div>
  )
}

export function Section({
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
    <section aria-labelledby={id} className="border-t border-navy py-12 md:py-16">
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

export function RegisterButton({
  onClick,
  label,
  innerRef,
  compact = false,
}: {
  onClick: () => void
  label: string
  innerRef?: Ref<HTMLButtonElement>
  compact?: boolean
}) {
  return (
    <button
      ref={innerRef}
      type="button"
      onClick={onClick}
      className={`hp-focus hp-head inline-flex min-h-[48px] items-center justify-center gap-3 border-2 border-navy bg-orange text-deep-navy transition-transform active:translate-y-px ${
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

export function LineButton({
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
      className={`hp-focus inline-flex min-h-[48px] items-center justify-center gap-3 border-2 border-navy px-6 text-[16px] font-bold transition-colors ${
        filled
          ? 'bg-navy text-white hover:bg-deep-navy'
          : 'bg-white text-navy hover:bg-pale-navy'
      }`}
    >
      {children}
    </button>
  )
}
