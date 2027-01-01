import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet } from 'react-native';
import BoardYear from '../src/app/board-year';
import { deleteFromBoard, loadBoard, reportPost, type BoardThread } from '../src/board';
import { loadBoardAccess } from '../src/boardAccess';
import { clearBoardDraft, getReplyTarget, markSent, setDraft } from '../src/boardDraft';
import { COLORS } from '../src/hp/theme';

// 画面が隠れたとき・前に出たときの動きを、テストから起こせるようにする
let mockLeave: () => void = () => undefined;
let mockFocus: () => void = () => undefined;
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    ...jest.requireActual('expo-router'),
    router: { push: jest.fn(), dismissTo: jest.fn() },
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (effect: () => () => void) =>
      useEffect(() => {
        mockLeave = effect();
        mockFocus = () => {
          mockLeave = effect();
        };
        return () => mockLeave();
      }, [effect]),
  };
});
jest.mock('../src/boardAccess', () => ({ loadBoardAccess: jest.fn() }));
jest.mock('../src/board', () => ({
  loadBoard: jest.fn(),
  deleteFromBoard: jest.fn(),
  reportPost: jest.fn(),
}));

const post = (id: string, over: Partial<BoardThread> = {}) => ({
  id,
  authorName: '鈴木 花子',
  authorGradYear: 2008,
  authorSeminar: 'OR',
  body: `本文${id}`,
  deleted: false,
  createdAt: '2026-12-20T03:00:00.000Z',
  mine: false,
  ...over,
});
const threads: BoardThread[] = [
  {
    ...post('a', { authorName: '山田 太郎', authorSeminar: '品質管理', body: '来春に集まりませんか？', mine: true }),
    replies: [post('b', { body: 'いいですね！' })],
  },
  { ...post('c', { authorName: '', authorGradYear: null, body: 'この書き込みは消されました', deleted: true }), replies: [] },
];

const as = (ownYear: number | null, isAdmin = false) =>
  jest.mocked(loadBoardAccess).mockResolvedValue({ kind: 'ok', viewer: { isAdmin, ownYear } });
const at = (year: string) => jest.mocked(useLocalSearchParams).mockReturnValue({ year });
beforeEach(() => {
  jest.resetAllMocks();
  clearBoardDraft();
  as(2008);
  at('2008');
  jest.mocked(loadBoard).mockResolvedValue({ year: 2008, threads, nextToken: null });
});
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const open = async () => {
  await render(<BoardYear />);
  await screen.findByText('2008年卒の掲示板');
};

it.each([
  ['signedOut' as const, '掲示板は、承認された卒業生だけが見られます'],
  ['waiting' as const, '同窓会の承認をお待ちください'],
])('使えない人（%s）には、理由だけが出る', async (kind, message) => {
  jest.mocked(loadBoardAccess).mockResolvedValue({ kind });
  await render(<BoardYear />);
  expect(await screen.findByText(message)).toBeTruthy();
  expect(loadBoard).not.toHaveBeenCalled();
  expect(loadBoardAccess).toHaveBeenCalledWith(true);
});

it('読めなければ、そう出る', async () => {
  jest.mocked(loadBoard).mockRejectedValue(new Error('x'));
  await render(<BoardYear />);
  expect(await screen.findByText('読み込めませんでした。時間をおいて開き直してください')).toBeTruthy();
});

it('頼んだ年とちがう掲示板が返ったら、その年のものとして見せない', async () => {
  at('1995');
  await render(<BoardYear />);
  expect(await screen.findByText('読み込めませんでした。時間をおいて開き直してください')).toBeTruthy();
  expect(screen.queryByText('来春に集まりませんか？')).toBeNull();
});

it.each(['', 'abc', '20081'])('年が読めないとき（%s）は、選び直してもらう', async (year) => {
  at(year);
  await render(<BoardYear />);
  expect(screen.getByText('卒業年を選び直してください')).toBeTruthy();
  expect(loadBoard).not.toHaveBeenCalled();
});

it('「ほかの卒業年を選ぶ」で、入口に戻る', async () => {
  await open();
  await press('ほかの卒業年を選ぶ');
  expect(router.dismissTo).toHaveBeenCalledWith('/board');
});

it('書き込みと返事と、消された書き込みが出る', async () => {
  await open();
  expect(screen.getByText('山田 太郎（2008年卒・品質管理）')).toBeTruthy();
  expect(screen.getByText('来春に集まりませんか？')).toBeTruthy();
  expect(screen.getByText('鈴木 花子（2008年卒・OR）')).toBeTruthy();
  // 日付は名前と別の文字にして、狭い画面で途中から折り返さないようにする
  expect(screen.getAllByText('2026年12月20日')).toHaveLength(2);
  expect(screen.getByText('いいですね！')).toBeTruthy();
  expect(screen.getByText('この書き込みは消されました')).toBeTruthy();
});

it('返事と、消された書き込みには「返事を書く」が無い', async () => {
  await open();
  expect(screen.getAllByRole('button', { name: '返事を書く' })).toHaveLength(1);
});

it('自分の書き込みにだけ「消す」、他人の書き込みにだけ「通報する」が出る', async () => {
  await open();
  // 自分の書き込みは a、他人は返事の b、消された c にはどちらも出ない
  expect(screen.getAllByRole('button', { name: '消す' })).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: '通報する' })).toHaveLength(1);
});

it('「通報する」は塗りつぶさず、「返事を書く」より目立たせない', async () => {
  await open();
  const report = screen.getByRole('button', { name: '通報する' });
  const reply = screen.getByRole('button', { name: '返事を書く' });
  expect(StyleSheet.flatten(report.props.style).backgroundColor).toBe('transparent');
  expect(StyleSheet.flatten(reply.props.style).backgroundColor).toBe(COLORS.navy);
});

it('読む画面に入力欄は無い。「書き込む」で書く画面を開く', async () => {
  await open();
  expect(screen.queryByLabelText('書き込み')).toBeNull();
  await press('書き込む');
  expect(router.push).toHaveBeenCalledWith('/board-write');
});

it('「返事を書く」は、相手の書き込みを渡して書く画面を開く。URL に本文は出さない', async () => {
  await open();
  await press('返事を書く');
  expect(router.push).toHaveBeenCalledWith('/board-write?replyTo=a');
  expect(getReplyTarget('a')?.body).toBe('来春に集まりませんか？');
});

it('書きかけがあると、書くボタンの横に印が出る', async () => {
  await open();
  expect(screen.queryByText('書きかけがあります')).toBeNull();
  await act(async () => setDraft('途中'));
  expect(screen.getAllByText('書きかけがあります')).toHaveLength(1);
  await act(async () => setDraft('返事の途中', 'a'));
  expect(screen.getAllByText('書きかけがあります')).toHaveLength(2);
});

it('書き込みがまだ無いときは、最初のひとことを誘う', async () => {
  jest.mocked(loadBoard).mockResolvedValue({ year: 2008, threads: [], nextToken: null });
  await open();
  expect(screen.getByText('まだ書き込みはありません。最初のひとことをどうぞ')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '続きを読む' })).toBeNull();
});

const fresh = { ...post('n', { body: '新しい書き込み', mine: true }), replies: [] };

it('書く画面で送って戻ると、読み直して新しい書き込みを出す', async () => {
  await open();
  jest.mocked(loadBoard).mockResolvedValue({ year: 2008, threads: [fresh, ...threads], nextToken: null });
  await act(async () => {
    mockLeave();
    markSent();
    mockFocus();
  });
  expect(await screen.findByText('新しい書き込み')).toBeTruthy();
  expect(screen.getByText('書き込みました')).toBeTruthy();
  expect(loadBoard).toHaveBeenCalledTimes(2);
});

it('送らずに戻ったときは、読み直さない', async () => {
  await open();
  await act(async () => {
    mockLeave();
    mockFocus();
  });
  expect(loadBoard).toHaveBeenCalledTimes(1);
});

it('送っているあいだに戻っても、送れたときに出る', async () => {
  await open();
  jest.mocked(loadBoard).mockResolvedValue({ year: 2008, threads: [fresh, ...threads], nextToken: null });
  await act(async () => markSent());
  expect(await screen.findByText('新しい書き込み')).toBeTruthy();
});

it('返事を送って戻ると「返事を送りました」と出て、読み込んだ続きも消えない', async () => {
  const old = { ...post('d', { body: '古い話' }), replies: [] };
  const first = { year: 2008, threads, nextToken: 't1' };
  jest.mocked(loadBoard).mockResolvedValueOnce(first).mockResolvedValueOnce({ year: 2008, threads: [old], nextToken: null });
  await open();
  await press('続きを読む');
  await screen.findByText('古い話');
  jest.mocked(loadBoard)
    .mockResolvedValueOnce(first)
    .mockResolvedValueOnce({ year: 2008, threads: [{ ...old, replies: [post('e', { body: '懐かしい' })] }], nextToken: null });
  await act(async () => {
    mockLeave();
    markSent('d');
    mockFocus();
  });
  expect(await screen.findByText('懐かしい')).toBeTruthy();
  expect(screen.getByText('来春に集まりませんか？')).toBeTruthy();
  expect(screen.getByText('返事を送りました')).toBeTruthy();
});

it('送れたあとの読み直しに失敗しても、送れたことは伝える', async () => {
  await open();
  jest.mocked(loadBoard).mockRejectedValue(new Error('x'));
  await act(async () => {
    mockLeave();
    markSent();
    mockFocus();
  });
  expect(await screen.findByText('書き込みました。開き直すと表示されます')).toBeTruthy();
  expect(screen.getByText('来春に集まりませんか？')).toBeTruthy();
});

it('消すのは、確かめてから', async () => {
  jest.mocked(deleteFromBoard).mockResolvedValue();
  await open();
  await press('消す');
  expect(screen.getByText('この書き込みを消しますか？')).toBeTruthy();
  expect(deleteFromBoard).not.toHaveBeenCalled();
  await press('消す');
  expect(deleteFromBoard).toHaveBeenCalledWith('a');
  expect(screen.getAllByText('この書き込みは消されました')).toHaveLength(2);
  expect(screen.queryByText('来春に集まりませんか？')).toBeNull();
  // 返事は残る
  expect(screen.getByText('いいですね！')).toBeTruthy();
});

it('通報するのは確かめてから。送ったら「同窓会に知らせました」と出る', async () => {
  jest.mocked(reportPost).mockResolvedValue();
  await open();
  await press('通報する');
  expect(screen.getByText('この書き込みを同窓会に通報しますか？')).toBeTruthy();
  expect(reportPost).not.toHaveBeenCalled();
  await press('通報する');
  expect(reportPost).toHaveBeenCalledWith('b');
  expect(await screen.findByText('同窓会に知らせました')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '通報する' })).toBeNull();
});

it('通報できなければ、そう出る', async () => {
  jest.mocked(reportPost).mockRejectedValue(new Error('notFound'));
  await open();
  await press('通報する');
  await press('通報する');
  expect(await screen.findByText('書き込みが見つかりませんでした。開き直して確かめてください')).toBeTruthy();
});

it('続きがあるときだけ「続きを読む」が出て、後ろに足す', async () => {
  jest.mocked(loadBoard)
    .mockResolvedValueOnce({ year: 2008, threads, nextToken: 't1' })
    .mockResolvedValueOnce({ year: 2008, threads: [{ ...post('d', { body: '古い話' }), replies: [] }], nextToken: null });
  await open();
  await press('続きを読む');
  expect(loadBoard).toHaveBeenLastCalledWith(2008, 't1');
  expect(await screen.findByText('古い話')).toBeTruthy();
  expect(screen.getByText('来春に集まりませんか？')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '続きを読む' })).toBeNull();
});

const other = {
  year: 2010,
  threads: [{ ...post('z', { authorGradYear: 2010, body: '2010年の話' }), replies: [post('y', { body: '返事です' })] }],
  nextToken: null as string | null,
};
const openOther = async () => {
  at('2010');
  jest.mocked(loadBoard).mockResolvedValue(other);
  await render(<BoardYear />);
  await screen.findByText('2010年の話');
  expect(loadBoard).toHaveBeenCalledWith(2010);
};

it('ほかの卒業年の掲示板は、読めて通報できるが、書き込みも返事もできない', async () => {
  jest.mocked(reportPost).mockResolvedValue();
  await openOther();
  expect(screen.getByText('2010年卒の掲示板')).toBeTruthy();
  expect(screen.getByText('この年は読むだけです。書き込めるのは、2010年卒の会員だけです')).toBeTruthy();
  for (const name of ['書き込む', '返事を書く', '消す']) expect(screen.queryByRole('button', { name })).toBeNull();
  const reports = screen.getAllByRole('button', { name: '通報する' });
  expect(reports).toHaveLength(2);
  await fireEvent.press(reports[0]);
  await fireEvent.press(screen.getAllByRole('button', { name: '通報する' })[0]);
  expect(reportPost).toHaveBeenCalledWith('z');
});

it('会長は、ほかの年では通報せずに、どの書き込みも消せる', async () => {
  as(2008, true);
  jest.mocked(deleteFromBoard).mockResolvedValue();
  await openOther();
  expect(screen.queryByRole('button', { name: '通報する' })).toBeNull();
  expect(screen.queryByRole('button', { name: '書き込む' })).toBeNull();
  const buttons = screen.getAllByRole('button', { name: '消す' });
  expect(buttons).toHaveLength(2);
  await fireEvent.press(buttons[0]);
  await fireEvent.press(screen.getAllByRole('button', { name: '消す' })[0]);
  expect(deleteFromBoard).toHaveBeenCalledWith('z');
});

it('会長も、自分の卒業年には書き込める。自分の書き込みも他人の返事も消せる', async () => {
  as(2008, true);
  await open();
  expect(screen.getByRole('button', { name: '書き込む' })).toBeTruthy();
  expect(screen.getAllByRole('button', { name: '消す' })).toHaveLength(2);
});

it('登録の無い会長は、どの年も読むだけ', async () => {
  as(null, true);
  await open();
  expect(screen.queryByRole('button', { name: '書き込む' })).toBeNull();
  expect(screen.queryByRole('button', { name: '返事を書く' })).toBeNull();
});

it('ほかの年の続きも、同じ年を読む', async () => {
  at('2010');
  jest.mocked(loadBoard)
    .mockResolvedValueOnce({ ...other, nextToken: 't2' })
    .mockResolvedValueOnce({ year: 2010, threads: [], nextToken: null });
  await render(<BoardYear />);
  await screen.findByText('2010年の話');
  await press('続きを読む');
  expect(loadBoard).toHaveBeenLastCalledWith(2010, 't2');
});

it('書き込みが無いほかの年は、そう出る', async () => {
  at('1999');
  jest.mocked(loadBoard).mockResolvedValue({ year: 1999, threads: [], nextToken: null });
  await render(<BoardYear />);
  expect(await screen.findByText('この年の書き込みはまだありません')).toBeTruthy();
});
