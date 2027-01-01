// トップで自動で動く写真（一番上の入れ替え・昔の写真の帯）の決まり
export const HERO_INTERVAL_MS = 6000;
export const STRIP_INTERVAL_MS = 4000;

// 次の写真の番号。最後の次は先頭に戻る。1枚以下なら動かないので0
export function nextIndex(i: number, n: number): number {
  if (n <= 1) return 0;
  return (i + 1) % n;
}

// 自動で動かすのは、2枚以上あり、端末が「動きを減らす」設定でなく、人が止めていないときだけ
export function shouldAutoPlay(count: number, reduced: boolean, paused: boolean): boolean {
  return count > 1 && !reduced && !paused;
}
