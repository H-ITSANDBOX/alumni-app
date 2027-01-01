// トップの動きで共通に使う仕組み（動きを減らす設定・自動で送るタイマー）
import { useEffect, useState } from 'react'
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
