import { render } from '@testing-library/react-native';

// 画面ごとの設定（題・帯の有無）を読み取るため、Stack を置き換える
const screens: Record<string, Record<string, unknown>> = {};
jest.mock('expo-router', () => {
  const Stack = ({ children }: { children: React.ReactNode }) => <>{children}</>;
  Stack.Screen = ({ name, options }: { name: string; options: Record<string, unknown> }) => {
    screens[name] = options;
    return null;
  };
  return { Stack };
});
jest.mock('../src/amplify', () => ({}));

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

it('ほかの画面は帯を出したまま', () => {
  expect(screens.about.headerShown).toBeUndefined();
});


it('ホーム画面に置く案内の題', () => {
  expect(screens.install.title).toBe('ホーム画面に置く');
});

it('掲示板の入口・各年・書く画面の題', () => {
  expect(screens.board.title).toBe('卒業年の掲示板');
  expect(screens['board-year'].title).toBe('卒業年の掲示板');
  expect(screens['board-write'].title).toBe('掲示板に書く');
});
