import { parseTimeline } from '../src/hp/timeline';

it('「年｜出来事」を1行ずつ読む', () =>
  expect(parseTimeline('1965｜工学部に経営工学科ができる\n2008|理工学部ができる')).toEqual([
    { year: '1965', event: '工学部に経営工学科ができる' },
    { year: '2008', event: '理工学部ができる' },
  ]));

it('前後の空白と空行は無視する', () =>
  expect(parseTimeline('\n  1990年代 ｜ 研究室が増える  \n\n')).toEqual([{ year: '1990年代', event: '研究室が増える' }]));

it('Windows の改行でも読める', () =>
  expect(parseTimeline('1965｜A\r\n1970｜B')).toEqual([
    { year: '1965', event: 'A' },
    { year: '1970', event: 'B' },
  ]));

it('区切りが無い行・年か出来事が空の行は出さない', () => expect(parseTimeline('区切りなし\n｜出来事だけ\n2000｜')).toEqual([]));

it('出来事の中の2つ目の区切りは出来事に残す', () =>
  expect(parseTimeline('2011｜A｜B')).toEqual([{ year: '2011', event: 'A｜B' }]));

it('空の文章は空の一覧', () => expect(parseTimeline('')).toEqual([]));

it('写真の一覧は、届くまで空', () => {
  const photos = require('../src/hp/photos');
  expect(photos.HERO_PHOTO).toBeNull();
  expect(photos.SEASON_PHOTOS).toEqual([]);
  expect(photos.TIMELINE_PHOTOS).toEqual([]);
});

it('コードの置き場所のアドレスがある', () => {
  expect(require('../src/site').SITE.githubUrl).toBe('https://github.com/H-ITSANDBOX/alumni-app');
});
