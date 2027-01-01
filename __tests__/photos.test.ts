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
  it('7枚で、先頭は桜と正門', () => {
    expect(HERO_SLIDES).toHaveLength(7);
    expect(HERO_SLIDES[0].caption).toBe('桜の季節の小金井キャンパス正門');
  });

  it('今の写真（広げる）と昔の写真（焼いた写真のように置く）が交互', () => {
    expect(HERO_SLIDES.map((s) => s.kind)).toEqual(['wide', 'print', 'wide', 'print', 'wide', 'print', 'wide']);
  });

  it('昔の写真は全景の3枚で、年代と出典も付ける', () => {
    const prints = HERO_SLIDES.filter((s) => s.kind === 'print');
    expect(prints.map((s) => [s.caption, s.decade, s.credit])).toEqual(
      OLD_PHOTOS.slice(0, 3).map((p) => [p.caption, p.decade, p.credit]),
    );
  });
});
