import { HERO_SLIDES, OLD_PHOTOS } from '../src/hp/photos';

it('昔の写真には説明・年代・出典がある', () => {
  expect(OLD_PHOTOS).toHaveLength(14);
  for (const p of OLD_PHOTOS) {
    expect(p.caption).not.toBe('');
    expect(p.decade).not.toBe('');
    expect(p.credit).not.toBe('');
  }
});

it('『経営工学科の半世紀』の写真には出典が入る', () => {
  for (const p of OLD_PHOTOS) expect(p.credit).toBe('『経営工学科の半世紀』');
});

it('並びは古い順の一覧どおり', () => {
  expect(OLD_PHOTOS.slice(0, 3).map((p) => p.decade)).toEqual(['1964年', '1980年代', '2000年代']);
});

describe('一番上で入れ替える写真', () => {
  it('4枚で、先頭は桜と正門', () => {
    expect(HERO_SLIDES).toHaveLength(4);
    expect(HERO_SLIDES[0].caption).toBe('桜の季節の小金井キャンパス正門');
  });

  // 2027-01-01 会長の決定：昔の写真は小さいので一番上には入れない
  it('昔の写真は入れない', () => {
    const old = OLD_PHOTOS.map((p) => p.caption);
    for (const s of HERO_SLIDES) expect(old).not.toContain(s.caption);
  });
});
