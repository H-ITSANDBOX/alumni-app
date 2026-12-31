import { readFileSync } from 'fs';
import { join } from 'path';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { PublicPage, publicCta } from '../src/components/PublicPage';
import { gridBackground } from '../src/components/webStyle';
import { getSession } from '../src/auth';
import { COLORS } from '../src/hp/theme';

jest.mock('../src/auth', () => ({ getSession: jest.fn() }));
const session = (signedIn: boolean) => ({ signedIn, email: signedIn ? 'a@example.com' : null, groups: [] });
beforeEach(() => jest.mocked(getSession).mockReset().mockResolvedValue(session(false)));

const show = (page: Parameters<typeof PublicPage>[0]['page']) =>
  render(
    <PublicPage page={page}>
      <Text>中身</Text>
    </PublicPage>,
  );
const background = (name: string) => StyleSheet.flatten(screen.getByRole('link', { name }).props.style).backgroundColor;

it('ログインしていなければ右は「登録」、していれば「自分の情報」', () => {
  expect(publicCta(false)).toEqual({ label: '登録', href: '/register' });
  expect(publicCta(true)).toEqual({ label: '自分の情報', href: '/me' });
});

it('ログイン中は上の帯の右が「自分の情報」になる', async () => {
  jest.mocked(getSession).mockResolvedValue(session(true));
  await show('about');
  expect(await screen.findByRole('link', { name: '自分の情報' })).toBeTruthy();
  expect(screen.queryByRole('link', { name: '登録' })).toBeNull();
});

it('ログインの状態が分からないときは「登録」のまま', async () => {
  jest.mocked(getSession).mockRejectedValue(new Error('通信できない'));
  await show('about');
  expect(screen.getByRole('link', { name: '登録' })).toBeTruthy();
});

it('題・導入文・要点の表を出す', async () => {
  await show('subsidy');
  expect(screen.getByRole('heading', { name: '集まりへの補助' })).toBeTruthy();
  expect(screen.getByText('卒業生どうしの集まりに、同窓会から補助を出します。')).toBeTruthy();
  expect(screen.getByTestId('facts')).toBeTruthy();
  expect(screen.getByText('1人1,000円')).toBeTruthy();
  expect(screen.getByText('中身')).toBeTruthy();
});

it('帯に、トップ・掲示板・お知らせ・紹介・問い合わせ・個人情報の扱いへのリンクがある', async () => {
  await show('install');
  for (const name of ['経営工学 同窓会', 'トップ', '掲示板', 'お知らせ', '同窓会について', '問い合わせ', '個人情報の扱い']) {
    expect(screen.getByRole('link', { name })).toBeTruthy();
  }
});

it('要点が無いページは表を出さない', async () => {
  await show('install');
  expect(screen.queryByTestId('facts')).toBeNull();
});

it('導入文が空のページは、導入文の欄を出さない', async () => {
  await show('login');
  expect(screen.queryByTestId('lead')).toBeNull();
});

it('オレンジは1つだけ：自分のオレンジのボタンがある画面と登録の画面では、帯の「登録」を塗らない', async () => {
  await show('about');
  expect(background('登録')).toBe(COLORS.orange);
  await screen.unmount();
  for (const page of ['join', 'register'] as const) {
    await show(page);
    expect(background('登録')).not.toBe(COLORS.orange);
    await screen.unmount();
  }
});

it('写真を送る・集まりを呼びかけるへのリンクが無い', async () => {
  await show('subsidy');
  expect(screen.queryByRole('link', { name: /写真|呼びかけ/ })).toBeNull();
  const src = readFileSync(join(__dirname, '../src/components/PublicPage.tsx'), 'utf8');
  expect(src).not.toMatch(/photos\/send|gatherings/);
});

it('ネイティブでも描ける（Web 専用の方眼の背景と書体を使わない）', async () => {
  await show('about');
  expect(gridBackground).toEqual({ backgroundColor: COLORS.white });
  const title = StyleSheet.flatten(screen.getByRole('heading', { name: '同窓会について' }).props.style);
  expect(title.fontFamily).toBeUndefined();
});

it('Web では方眼の背景になる', () => {
  jest.isolateModules(() => {
    require('react-native').Platform.OS = 'web';
    const web = require('../src/components/webStyle');
    expect(web.gridBackground.backgroundImage).toContain('linear-gradient');
    expect(web.webFont.fontFamily).toContain('Zen Kaku Gothic New');
  });
});

it('関連する項目のリンクを、content.ts のとおり右（狭い画面は下）に出す', async () => {
  await show('install');
  expect(screen.getByTestId('links')).toBeTruthy();
  expect(screen.getByRole('link', { name: '登録する' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'ログイン' })).toBeTruthy();
});

it('関連する項目が無いページは、その欄を出さない', async () => {
  await show('notices');
  expect(screen.queryByTestId('links')).toBeNull();
});

it('本文の見出しは、下線つきの2段目の見出しになる', async () => {
  const { PublicSection } = require('../src/components/PublicPage');
  await render(
    <PublicSection title="手伝えること">
      <Text>本文</Text>
    </PublicSection>,
  );
  expect(screen.getByRole('heading', { name: '手伝えること' })).toBeTruthy();
});
