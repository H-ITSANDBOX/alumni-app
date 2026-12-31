import { homeSections, photoSrc, showStickyBar } from '../src/hp/homeSections';

const photo = { src: 'a.jpg', caption: '桜の小金井' };
const oldPhoto = { ...photo, decade: '1964年', credit: '『経営工学科の半世紀』' };

it('中身が無い欄は出さない', () =>
  expect(homeSections({ timeline: [], seasonPhotos: [], oldPhotos: [], instagramUrl: null })).toEqual({
    timeline: false,
    seasonPhotos: false,
    instagram: false,
    oldPhotos: false,
  }));

it('中身がある欄は出す', () =>
  expect(
    homeSections({
      timeline: [{ year: '1965', event: 'できる' }],
      seasonPhotos: [photo],
      oldPhotos: [oldPhoto],
      instagramUrl: 'https://instagram.com/x',
    }),
  ).toEqual({ timeline: true, seasonPhotos: true, instagram: true, oldPhotos: true }));

it('昔の写真が0枚なら欄を出さない', () => {
  expect(homeSections({ timeline: [], seasonPhotos: [], oldPhotos: [], instagramUrl: null }).oldPhotos).toBe(false);
  expect(homeSections({ timeline: [], seasonPhotos: [], oldPhotos: [oldPhoto], instagramUrl: null }).oldPhotos).toBe(true);
});

it('下の登録の帯は、一番上の登録ボタンが見えなくなっていて、ログインしていないときだけ出す', () => {
  expect(showStickyBar(false, false)).toBe(true);
  expect(showStickyBar(false, true)).toBe(false);
  expect(showStickyBar(true, false)).toBe(false);
});

it('写真の置き場所を、埋め込みの部品に渡せる文字にする', () => {
  expect(photoSrc('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
  expect(photoSrc({ uri: '/assets/a.jpg' })).toBe('/assets/a.jpg');
});
