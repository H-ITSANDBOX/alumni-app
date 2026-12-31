import { render } from '@testing-library/react-native';

// 画面ごとの設定（題・帯の有無）を読み取るため、Stack を置き換える
const screens: Record<string, Record<string, unknown>> = {};
let mockScreenDefaults: Record<string, unknown> = {};
jest.mock('expo-router', () => {
  const Stack = ({ children, screenOptions }: { children: React.ReactNode; screenOptions: Record<string, unknown> }) => {
    mockScreenDefaults = screenOptions;
    return <>{children}</>;
  };
  Stack.Screen = ({ name, options }: { name: string; options: Record<string, unknown> }) => {
    screens[name] = options;
    return null;
  };
  return { Stack };
});
jest.mock('../src/amplify', () => ({}));

import { COLORS } from '../src/hp/theme';
import RootLayout from '../src/app/_layout';

beforeAll(async () => {
  await render(<RootLayout />);
});

it('トップは画面の題の帯を出さない（写真から始める）', () => {
  expect(screens.index.headerShown).toBe(false);
});

it('トップのブラウザのタブの題は残す', () => {
  expect(screens.index.title).toBe('同窓会アプリ');
});

it('誰でも見られる画面は、共通の枠が帯を出すので、画面の題の帯を出さない', () => {
  for (const name of ['about', 'subsidy', 'privacy', 'contact', 'join', 'install', 'login', 'register', 'forgot', 'notices/index', 'notices/[id]']) {
    expect([name, screens[name].headerShown]).toEqual([name, false]);
  }
});

it('ログイン後の画面は帯を出したまま', () => {
  expect(screens.me.headerShown).toBeUndefined();
});

it('ホーム画面に置く案内の題', () => {
  expect(screens.install.title).toBe('ホーム画面に置く');
});

it('掲示板の入口・各年・書く画面の題', () => {
  expect(screens.board.title).toBe('卒業年の掲示板');
  expect(screens['board-year'].title).toBe('卒業年の掲示板');
  expect(screens['board-write'].title).toBe('掲示板に書く');
});

it('ログイン後の画面の見出しは、白地に紺の太字', () => {
  expect(mockScreenDefaults.headerStyle).toMatchObject({ backgroundColor: COLORS.white });
  expect(mockScreenDefaults.headerTitleStyle).toMatchObject({ color: COLORS.navy, fontWeight: 'bold' });
  expect(mockScreenDefaults.headerTintColor).toBe(COLORS.navy);
});
