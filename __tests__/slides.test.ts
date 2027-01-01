import { HERO_INTERVAL_MS, STRIP_INTERVAL_MS, nextIndex, shouldAutoPlay } from '../src/hp/slides';

it('次の写真の番号は、最後の次で先頭に戻る', () => {
  expect(nextIndex(0, 3)).toBe(1);
  expect(nextIndex(2, 3)).toBe(0);
});

it('写真が1枚以下なら、番号はいつも0', () => {
  expect(nextIndex(0, 1)).toBe(0);
  expect(nextIndex(0, 0)).toBe(0);
});

it('自動で動かすのは、2枚以上で、動きを減らす設定でなく、止めていないときだけ', () => {
  expect(shouldAutoPlay(1, false, false)).toBe(false);
  expect(shouldAutoPlay(3, true, false)).toBe(false);
  expect(shouldAutoPlay(3, false, true)).toBe(false);
  expect(shouldAutoPlay(3, false, false)).toBe(true);
});

it('一番上は6秒ごと、帯は4秒ごと', () => {
  expect(HERO_INTERVAL_MS).toBe(6000);
  expect(STRIP_INTERVAL_MS).toBe(4000);
});
