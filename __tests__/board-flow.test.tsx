import { act, fireEvent, screen } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import BoardEntrance from '../src/app/board';
import BoardWrite from '../src/app/board-write';
import BoardYear from '../src/app/board-year';
import { loadBoard, loadBoardYears, postToBoard } from '../src/board';
import { loadBoardAccess } from '../src/boardAccess';
import { clearBoardDraft } from '../src/boardDraft';

// 入口・読む画面・書く画面の行き来を、本物の expo-router で確かめる
jest.mock('../src/boardAccess', () => ({ loadBoardAccess: jest.fn() }));
jest.mock('../src/board', () => ({ loadBoard: jest.fn(), loadBoardYears: jest.fn(), postToBoard: jest.fn() }));

// 本物（_layout.tsx）と同じ Stack。下の画面は開いたまま残る
const routes = { _layout: () => <Stack />, board: BoardEntrance, 'board-year': BoardYear, 'board-write': BoardWrite };
const thread = (id: string, body: string) => ({
  id, authorName: '山田 太郎', authorGradYear: 2008, authorSeminar: 'OR', body,
  deleted: false, createdAt: '2026-12-20T03:00:00.000Z', mine: false, replies: [],
});
const page = (...threads: ReturnType<typeof thread>[]) => ({ year: 2008, threads, nextToken: null });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.resetAllMocks();
  clearBoardDraft();
  jest.mocked(loadBoardAccess).mockResolvedValue({ kind: 'ok', viewer: { isAdmin: false, ownYear: 2008 } });
  jest.mocked(loadBoard).mockResolvedValue(page(thread('a', '元の書き込み')));
  jest.mocked(loadBoardYears).mockResolvedValue([{ year: 2008, members: 5, recent: 1 }]);
  jest.mocked(postToBoard).mockResolvedValue();
});

it('入口で年を押すとその年が開く。書きかけて戻ると印が出て、送ると掲示板に戻って新しい書き込みが出る', async () => {
  await renderRouter(routes, { initialUrl: '/board' });
  await fireEvent.press(await screen.findByRole('link', { name: /^2008年卒の掲示板（自分の卒業年）、登録5人/ }));
  await screen.findByText('元の書き込み');
  await press('書き込む');
  await fireEvent.changeText(await screen.findByLabelText('書き込み'), '途中まで');
  await press('掲示板に戻る');
  expect(screen).toHavePathnameWithParams('/board-year?year=2008');
  expect(await screen.findByText('書きかけがあります')).toBeTruthy();

  await press('書き込む');
  expect((await screen.findByLabelText('書き込み')).props.value).toBe('途中まで');
  jest.mocked(loadBoard).mockResolvedValue(page(thread('n', '途中まで'), thread('a', '元の書き込み')));
  await press('書き込む');
  expect(await screen.findByText('書き込みました')).toBeTruthy();
  expect(screen).toHavePathnameWithParams('/board-year?year=2008');
  expect(screen.getByText('途中まで')).toBeTruthy();
  expect(loadBoard).toHaveBeenCalledTimes(2);
  jest.mocked(loadBoardYears).mockResolvedValue([{ year: 2008, members: 5, recent: 2 }]);
  await press('ほかの卒業年を選ぶ');
  expect(screen).toHavePathname('/board');
  expect(await screen.findByText('この30日の書き込み 2件')).toBeTruthy();
});

it('書く画面を直接開いたときも、送ると掲示板が開く', async () => {
  await renderRouter(routes, { initialUrl: '/board-write' });
  await fireEvent.changeText(await screen.findByLabelText('書き込み'), '元気です');
  await press('書き込む');
  await act(async () => undefined);
  expect(screen).toHavePathnameWithParams('/board-year?year=2008');
  expect(await screen.findByText('元の書き込み')).toBeTruthy();
});
