import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import BoardWrite from '../src/app/board-write';
import { postToBoard } from '../src/board';
import { loadBoardAccess, type BoardAccess } from '../src/boardAccess';
import { clearBoardDraft, getDraft, setReplyTarget, takeSent } from '../src/boardDraft';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
jest.mock('../src/boardAccess', () => ({ loadBoardAccess: jest.fn() }));
jest.mock('../src/board', () => ({ postToBoard: jest.fn() }));

const parent = {
  id: 'a', authorName: '山田 太郎', authorGradYear: 2008, authorSeminar: '品質管理', body: '来春に集まりませんか？',
  deleted: false, createdAt: '2026-12-20T03:00:00.000Z', mine: false,
};
const as = (access: BoardAccess) => jest.mocked(loadBoardAccess).mockResolvedValue(access);
const approved = (ownYear: number | null) => as({ kind: 'ok', viewer: { isAdmin: false, ownYear } });
beforeEach(() => {
  jest.resetAllMocks();
  clearBoardDraft();
  approved(2008);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const open = async (label = '書き込み') => {
  const view = await render(<BoardWrite />);
  await screen.findByLabelText(label);
  return view;
};
const openReply = () => {
  setReplyTarget(parent);
  jest.mocked(useLocalSearchParams).mockReturnValue({ replyTo: 'a' });
  return open('返事');
};

it('入力欄の上に、どの年の掲示板かと、だれに名前が見えるかを書く', async () => {
  await open();
  expect(screen.getByText('2008年卒の掲示板')).toBeTruthy();
  expect(screen.getByText('書き込むと、ほかの卒業年を含む会員全員に、名前・卒業年・ゼミが見えます')).toBeTruthy();
});

it('送ると掲示板に戻り、書きかけは消える', async () => {
  jest.mocked(postToBoard).mockResolvedValue();
  await open();
  await type('書き込み', '元気です');
  await press('書き込む');
  expect(postToBoard).toHaveBeenCalledWith('元気です', undefined);
  expect(router.dismissTo).toHaveBeenCalledWith('/board-year?year=2008');
  expect(getDraft()).toBe('');
  expect(takeSent()).toEqual({ parentId: undefined });
});

it('返事の画面には相手の書き込みが出て、それを指して送る', async () => {
  jest.mocked(postToBoard).mockResolvedValue();
  await openReply();
  expect(screen.getByText('山田 太郎（2008年卒・品質管理）')).toBeTruthy();
  expect(screen.getByText('来春に集まりませんか？')).toBeTruthy();
  await type('返事', '行きます');
  await press('返事を送る');
  expect(postToBoard).toHaveBeenCalledWith('行きます', 'a');
  expect(router.dismissTo).toHaveBeenCalledWith('/board-year?year=2008');
  expect(takeSent()).toEqual({ parentId: 'a' });
});

it('書きかけて戻っても、開き直すと続きから書ける。返事の書きかけとは混ざらない', async () => {
  const first = await open();
  await type('書き込み', '途中まで');
  await press('掲示板に戻る');
  expect(router.dismissTo).toHaveBeenCalledWith('/board-year?year=2008');
  expect(postToBoard).not.toHaveBeenCalled();
  await first.unmount();
  const reply = await openReply();
  expect(screen.getByLabelText('返事').props.value).toBe('');
  await reply.unmount();
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  await open();
  expect(screen.getByLabelText('書き込み').props.value).toBe('途中まで');
});

it.each([
  ['   ', '本文を入力してください'],
  ['あ'.repeat(1001), '1000字までにしてください'],
])('空や長すぎる書き込みは送らない', async (body, message) => {
  await open();
  await type('書き込み', body);
  await press('書き込む');
  expect(screen.getByText(message)).toBeTruthy();
  expect(postToBoard).not.toHaveBeenCalled();
});

it.each([
  ['badParent', '返事を付けられませんでした。開き直して確かめてください'],
  ['tooLong', '1000字までにしてください'],
  ['notAllowed', 'この操作はできません'],
  ['不明', 'できませんでした。もう一度押してください'],
])('断られたとき（%s）は、日本語で出して入力を残し、掲示板に戻らない', async (reason, message) => {
  jest.mocked(postToBoard).mockRejectedValue(new Error(reason));
  await open();
  await type('書き込み', '元気です');
  await press('書き込む');
  expect(await screen.findByText(message)).toBeTruthy();
  expect(screen.getByLabelText('書き込み').props.value).toBe('元気です');
  expect(getDraft()).toBe('元気です');
  expect(router.dismissTo).not.toHaveBeenCalled();
  expect(takeSent()).toBeNull();
});

it('送っているあいだに自分で戻った人は、あとから動かさない', async () => {
  const view = await open();
  jest.mocked(postToBoard).mockImplementation(async () => {
    await view.unmount();
  });
  await type('書き込み', '元気です');
  await press('書き込む');
  expect(router.dismissTo).not.toHaveBeenCalled();
  expect(takeSent()).not.toBeNull();
});

it('返事の画面を直接開いたときは、掲示板から選び直してもらう', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ replyTo: 'zzz' });
  await render(<BoardWrite />);
  expect(await screen.findByText('返事をする書き込みを、掲示板から選び直してください')).toBeTruthy();
  expect(screen.queryByLabelText('返事')).toBeNull();
});

it.each([
  ['signedOut' as const, '掲示板は、承認された卒業生だけが見られます'],
  ['waiting' as const, '同窓会の承認をお待ちください'],
])('使えない人（%s）には、入力欄を出さずに理由を出す', async (kind, message) => {
  as({ kind });
  await render(<BoardWrite />);
  expect(await screen.findByText(message)).toBeTruthy();
  expect(screen.queryByLabelText('書き込み')).toBeNull();
});

it('卒業年の登録が無い会長には、登録の案内を出す', async () => {
  approved(null);
  await render(<BoardWrite />);
  expect(await screen.findByText('「自分の情報」で卒業年を登録すると、掲示板に書き込めます')).toBeTruthy();
  expect(screen.queryByLabelText('書き込み')).toBeNull();
});
