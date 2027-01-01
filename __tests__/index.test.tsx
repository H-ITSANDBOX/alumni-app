import { render } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import Home from '../src/app/index';
import { getSession } from '../src/auth';
import { listNotices } from '../src/notices';
import { SITE } from '../src/site';
import { getSiteText } from '../src/siteText';
import type { HomePageProps } from '../src/v0/types';

let last: HomePageProps | undefined;
jest.mock('../src/v0/HomePage', () => (props: HomePageProps) => {
  last = props;
  return null;
});
jest.mock('../src/notices', () => ({ ...jest.requireActual('../src/notices'), listNotices: jest.fn() }));
jest.mock('../src/siteText', () => ({ getSiteText: jest.fn() }));
jest.mock('../src/auth', () => ({ getSession: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const texts: Record<string, string> = {
  intro: '卒業生は全員が会員です',
  now: '最初の言い出しっぺを待っています',
  aiStory: '同窓会と AI で作っています',
  timeline: '1965｜経営工学科ができる\n2008｜理工学部ができる',
};
const notice = (n: number) => ({ id: `n${n}`, title: `お知らせ${n}番`, body: '本文', publishedAt: `2026-12-0${n}T00:00:00.000Z` });
const props = () => {
  if (!last) throw new Error('HomePage が出ていない');
  return last;
};

beforeEach(() => {
  last = undefined;
  jest.mocked(getSiteText).mockImplementation(async (key) => texts[key]);
  jest.mocked(listNotices).mockResolvedValue([4, 3, 2, 1].map(notice));
  jest.mocked(getSession).mockResolvedValue({ signedIn: false, email: null, groups: [] });
});

const settle = () => new Promise((r) => setTimeout(r, 0));

it('文章4つを読んで渡し、年表は読み取った一覧にする', async () => {
  await render(<Home />);
  await settle();
  expect(props().siteName).toBe(SITE.name);
  expect(props().intro).toBe(texts.intro);
  expect(props().now).toBe(texts.now);
  expect(props().aiStory).toBe(texts.aiStory);
  expect(props().timeline).toEqual([
    { year: '1965', event: '経営工学科ができる' },
    { year: '2008', event: '理工学部ができる' },
  ]);
});

it('お知らせは新しい3件を日付つきで渡す', async () => {
  await render(<Home />);
  await settle();
  expect(props().notices).toEqual([
    { id: 'n4', title: 'お知らせ4番', date: '2026年12月4日' },
    { id: 'n3', title: 'お知らせ3番', date: '2026年12月3日' },
    { id: 'n2', title: 'お知らせ2番', date: '2026年12月2日' },
  ]);
});

it('お知らせを読めなければ error を渡す', async () => {
  jest.mocked(listNotices).mockRejectedValue(new Error('通信できない'));
  await render(<Home />);
  await settle();
  expect(props().notices).toBe('error');
});

it('ログイン中なら signedIn は true', async () => {
  jest.mocked(getSession).mockResolvedValue({ signedIn: true, email: 'a@example.com', groups: [] });
  await render(<Home />);
  await settle();
  expect(props().signedIn).toBe(true);
});

it('ログイン状態を調べられなければ signedIn は false', async () => {
  jest.mocked(getSession).mockRejectedValue(new Error('通信できない'));
  await render(<Home />);
  await settle();
  expect(props().signedIn).toBe(false);
});

it('リンク先と写真を渡す', async () => {
  await render(<Home />);
  await settle();
  expect(props().facebookUrl).toBe(SITE.facebookUrl);
  expect(props().instagramUrl).toBe(SITE.instagramUrl);
  expect(props().githubUrl).toBe(SITE.githubUrl);
  expect(props().heroSlides[0]).toMatchObject({ caption: '桜の季節の小金井キャンパス正門', kind: 'wide' });
  expect(props().heroSlides[1]).toMatchObject({ kind: 'print', decade: '1964年', credit: '『経営工学科の半世紀』' });
  expect(props().seasonPhotos.map((p) => p.caption)).toContain('卒業式の朝、袴姿で小金井キャンパスの正門へ');
  expect(props().seasonPhotos.map((p) => p.caption)).toContain('冬の夕方の校舎');
  expect(props().seasonPhotos).toHaveLength(7);
  expect(props().timelinePhotos).toEqual([]);
  expect(props().oldPhotos).toHaveLength(14);
  expect(props().oldPhotos[0]).toMatchObject({ decade: '1964年', caption: '麻布から移転した当時の全景', credit: '『経営工学科の半世紀』' });
});

it('go は画面の移動、openUrl は外のページを開く', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<Home />);
  await settle();
  await props().go('/register');
  expect(router.push).toHaveBeenCalledWith('/register');
  await props().openUrl(SITE.facebookUrl);
  expect(open).toHaveBeenCalledWith(SITE.facebookUrl);
});
