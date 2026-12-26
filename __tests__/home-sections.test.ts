import { homeSections, photoSrc, showStickyBar } from '../src/hp/homeSections';

const photo = { src: 'a.jpg', caption: '桜の小金井' };

it('中身が無い欄は出さない', () =>
  expect(homeSections({ timeline: [], seasonPhotos: [], instagramUrl: null })).toEqual({
    timeline: false,
    seasonPhotos: false,
    instagram: false,
  }));

it('中身がある欄は出す', () =>
  expect(
    homeSections({ timeline: [{ year: '1965', event: 'できる' }], seasonPhotos: [photo], instagramUrl: 'https://instagram.com/x' }),
  ).toEqual({ timeline: true, seasonPhotos: true, instagram: true }));

it('下の登録の帯は、一番上の登録ボタンが見えなくなっていて、ログインしていないときだけ出す', () => {
  expect(showStickyBar(false, false)).toBe(true);
  expect(showStickyBar(false, true)).toBe(false);
  expect(showStickyBar(true, false)).toBe(false);
});

it('写真の置き場所を、埋め込みの部品に渡せる文字にする', () => {
  expect(photoSrc('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
  expect(photoSrc({ uri: '/assets/a.jpg' })).toBe('/assets/a.jpg');
});
