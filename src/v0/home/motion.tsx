// トップの動きで共通に使う仕組み（動きを減らす設定・自動で送るタイマー）
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { nextIndex } from '../../hp/slides'

// 端末が「動きを減らす」設定なら true。設定が変わったら追いかける
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
    const onChange = () => setReduced(query.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])
  return reduced
}

// running のあいだだけ、intervalMs ごとに番号を進める。止めたり画面を離れたりしたらタイマーを片付ける
export function useAutoAdvance(count: number, intervalMs: number, running: boolean): [number, (i: number) => void] {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setIndex((i) => nextIndex(i, count)), intervalMs)
    return () => clearInterval(id)
  }, [count, intervalMs, running])
  return [index, setIndex]
}

// 画面に入ったら下からふわっと出す欄。一度出たら消さない。それより上の欄もまとめて出す
// 透明にする CSS はルートに hp-motion が付いたとき（画面に入ったかを調べられるとき）だけ効くので、調べられない端末でも欄は見える
export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        // 下へ飛んだとき（ボタンやリンクで一気に移ったとき）、飛ばした上の欄も一緒に出す
        for (const other of Array.from(document.querySelectorAll('.hp-reveal'))) {
          other.classList.add('is-in')
          if (other === el) break
        }
        observer.disconnect()
      },
      { threshold: 0.08 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={ref} className="hp-reveal">
      {children}
    </div>
  )
}
