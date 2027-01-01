import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import BoardEntrance from '../src/app/board';
import { loadBoardYears } from '../src/board';
import { loadBoardAccess } from '../src/boardAccess';
import { clearBoardDraft, markSent } from '../src/boardDraft';
import { COLORS } from '../src/hp/theme';

// 画面が前に出たときの動きを、テストから起こせるようにする
let mockFocus: () => void = () => undefined;
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    ...jest.requireActual('expo-router'),
    useFocusEffect: (effect: () => void) =>
      useEffect(() => {
        mockFocus = effect;
        effect();
      }, [effect]),
  };
});
jest.mock('../src/board', () => ({ loadBoardYears: jest.fn() }));
jest.mock('../src/boardAccess', () => ({ loadBoardAccess: jest.fn() }));

const as = (ownYear: number | null, isAdmin = false) =>
  jest.mocked(loadBoardAccess).mockResolvedValue({ kind: 'ok', viewer: { isAdmin, ownYear } });
const years = () => screen.getAllByRole('link', { name: /年卒の掲示板/ }).map((l) => Number(/^\d+/.exec(l.props.accessibilityLabel)?.[0]));
const look = (name: RegExp) => StyleSheet.flatten(screen.getByRole('link', { name }).props.style);
const open = async () => {
  await render(<BoardEntrance />);
  await screen.findByText('どの年の掲示板も読めます。書き込めるのは、自分の卒業年だけです');
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-29T00:00:00.000Z'), doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick', 'setTimeout'] });
  jest.resetAllMocks();
  clearBoardDraft();
  as(2008);
  jest.mocked(loadBoardYears).mockResolvedValue([
    { year: 1995, members: 4, recent: 0 },
    { year: 2008, members: 12, recent: 7 },
    { year: 2009, members: 3, recent: 2 },
    { year: 2019, members: 0, recent: 1 },
  ]);
});
afterEach(() => jest.useRealTimers());

it('1990年卒から今年までの入口が、年代ごとに並ぶ', async () => {
  await open();
  expect(years()).toEqual(Array.from({ length: 37 }, (_, i) => 1990 + i));
  for (const label of ['1990年代', '2000年代', '2010年代', '2020年代']) expect(screen.getByText(label)).toBeTruthy();
});

it('自分の卒業年は、いちばん上のボタンでも開けて、一覧でも色で分かる', async () => {
  await open();
  expect(screen.getByRole('link', { name: '自分の卒業年（2008年卒）を開く' })).toBeTruthy();
  expect(look(/^2008年卒の掲示板（自分の卒業年）/).borderColor).toBe(COLORS.orange);
  expect(look(/^2009年卒/).borderColor).not.toBe(COLORS.orange);
});

it('年ごとに登録人数とこの30日の書き込みが出て、書き込みが多いほど色が濃い', async () => {
  await open();
  expect(await screen.findByRole('link', { name: '2008年卒の掲示板（自分の卒業年）、登録12人、この30日の書き込み7件' })).toBeTruthy();
  expect(screen.getByRole('link', { name: '1995年卒の掲示板、登録4人' })).toBeTruthy();
  expect(screen.getByRole('link', { name: '2019年卒の掲示板、この30日の書き込み1件' })).toBeTruthy();
  expect(screen.getByRole('link', { name: '2001年卒の掲示板' })).toBeTruthy();
  const colors = [/^2008年卒/, /^2009年卒/, /^1995年卒/, /^2001年卒/].map((n) => look(n).backgroundColor);
  expect(new Set(colors).size).toBe(4);
  expect(colors[0]).toBe(COLORS.navy);
});

it('全体と年代ごとの合計が出る', async () => {
  await open();
  expect(await screen.findByText('登録 19人（3の卒業年）')).toBeTruthy();
  expect(screen.getByText('この30日の書き込み 10件')).toBeTruthy();
  expect(screen.getByText('登録 15人・書き込み 9件')).toBeTruthy();
});

it('人数を読めなくても、入口は使える。次に開いたときに読み直す', async () => {
  jest.mocked(loadBoardYears).mockRejectedValueOnce(new Error('x'));
  await open();
  expect(await screen.findByText('人数と書き込みの数を読めませんでした。掲示板は開けます')).toBeTruthy();
  expect(years()).toHaveLength(37);
  await act(async () => mockFocus());
  expect(await screen.findByText('登録 19人（3の卒業年）')).toBeTruthy();
});

it('年を行き来するだけでは読み直さず、自分が書いたあとは読み直す', async () => {
  await open();
  await screen.findByText('登録 19人（3の卒業年）');
  await act(async () => mockFocus());
  expect(loadBoardYears).toHaveBeenCalledTimes(1);
  await act(async () => {
    markSent();
    mockFocus();
  });
  expect(loadBoardYears).toHaveBeenCalledTimes(2);
});

it('1989年以前は、押すと1950年卒から出る', async () => {
  await open();
  await fireEvent.press(screen.getByRole('button', { name: '1989年以前の卒業年も出す' }));
  expect(years()).toEqual(Array.from({ length: 77 }, (_, i) => 1950 + i));
  expect(screen.queryByRole('button', { name: '1989年以前の卒業年も出す' })).toBeNull();
});

it('自分の卒業年が1989年以前の人には、はじめから出る', async () => {
  as(1984);
  await open();
  expect(screen.getByRole('link', { name: /^1984年卒の掲示板（自分の卒業年）/ })).toBeTruthy();
  expect(screen.getByRole('link', { name: '自分の卒業年（1984年卒）を開く' })).toBeTruthy();
});

it('登録の無い会長には、入口と、登録の案内が出る', async () => {
  as(null, true);
  await open();
  expect(screen.getByText('「自分の情報」で卒業年を登録すると、掲示板に書き込めます')).toBeTruthy();
  expect(years()).toHaveLength(37);
});

it.each([
  ['signedOut' as const, '掲示板は、承認された卒業生だけが見られます'],
  ['waiting' as const, '同窓会の承認をお待ちください'],
])('使えない人（%s）には、入口を出さずに理由を出す', async (kind, message) => {
  jest.mocked(loadBoardAccess).mockResolvedValue({ kind });
  await render(<BoardEntrance />);
  expect(await screen.findByText(message)).toBeTruthy();
  expect(screen.queryByRole('link', { name: /年卒の掲示板/ })).toBeNull();
});

it('読めなければ、そう出る', async () => {
  jest.mocked(loadBoardAccess).mockRejectedValue(new Error('x'));
  await render(<BoardEntrance />);
  expect(await screen.findByText('読み込めませんでした。時間をおいて開き直してください')).toBeTruthy();
});
