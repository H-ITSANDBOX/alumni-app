import { fireEvent, render, screen } from '@testing-library/react-native';
import Board from '../src/app/board';
import { getSession } from '../src/auth';
import { deleteFromBoard, loadBoard, postToBoard, reportPost, type BoardThread } from '../src/board';

jest.mock('../src/auth', () => ({ getSession: jest.fn() }));
jest.mock('../src/board', () => ({
  loadBoard: jest.fn(),
  postToBoard: jest.fn(),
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

const as = (groups: string[], signedIn = true) =>
  jest.mocked(getSession).mockResolvedValue({ signedIn, email: signedIn ? 'a@example.com' : null, groups });
beforeEach(() => {
  jest.resetAllMocks();
  as(['members']);
  jest.mocked(loadBoard).mockResolvedValue({ year: 2008, threads, nextToken: null });
});
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const open = async () => {
  await render(<Board />);
  await screen.findByText('2008年卒の掲示板');
};

it('ログインしていない人には、案内とログインへのリンクだけが出る', async () => {
  as([], false);
  await render(<Board />);
  expect(await screen.findByText('掲示板は、承認された卒業生だけが見られます')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'ログイン' })).toBeTruthy();
  expect(loadBoard).not.toHaveBeenCalled();
});

it('承認待ちの人には、待つ案内が出る', async () => {
  as([]);
  await render(<Board />);
  expect(await screen.findByText('会長の承認をお待ちください')).toBeTruthy();
  expect(loadBoard).not.toHaveBeenCalled();
  expect(getSession).toHaveBeenCalledWith(true);
});

it('読めなければ、そう出る', async () => {
  jest.mocked(loadBoard).mockRejectedValue(new Error('x'));
  await render(<Board />);
  expect(await screen.findByText('読み込めませんでした。時間をおいて開き直してください')).toBeTruthy();
});

it('卒業年の登録が無ければ、登録の案内が出る', async () => {
  as(['admins']);
  jest.mocked(loadBoard).mockResolvedValue({ year: null, threads: [], nextToken: null });
  await render(<Board />);
  expect(await screen.findByText('「自分の情報」で卒業年を登録すると、掲示板を使えます')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '書き込む' })).toBeNull();
});

it('書き込みと返事と、消された書き込みが出る', async () => {
  await open();
  expect(screen.getByText('山田 太郎（2008年卒・品質管理） 2026年12月20日')).toBeTruthy();
  expect(screen.getByText('来春に集まりませんか？')).toBeTruthy();
  expect(screen.getByText('鈴木 花子（2008年卒・OR） 2026年12月20日')).toBeTruthy();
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

it('書き込む欄の上に、名前が見えることを書く', async () => {
  await open();
  expect(screen.getByText('書き込むと、同じ卒業年の会員に名前が見えます')).toBeTruthy();
});

it('書き込みがまだ無いときは、最初のひとことを誘う', async () => {
  jest.mocked(loadBoard).mockResolvedValue({ year: 2008, threads: [], nextToken: null });
  await open();
  expect(screen.getByText('まだ書き込みはありません。最初のひとことをどうぞ')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '続きを読む' })).toBeNull();
});

it('書き込むと、送ってから読み直し、欄は空になる', async () => {
  jest.mocked(postToBoard).mockResolvedValue();
  await open();
  await fireEvent.changeText(screen.getByLabelText('書き込み'), '元気です');
  await press('書き込む');
  expect(postToBoard).toHaveBeenCalledWith('元気です', undefined);
  expect(loadBoard).toHaveBeenCalledTimes(2);
  expect(screen.getByLabelText('書き込み').props.value).toBe('');
});

it('返事は、親の書き込みを指して送る', async () => {
  jest.mocked(postToBoard).mockResolvedValue();
  await open();
  await press('返事を書く');
  await fireEvent.changeText(screen.getByLabelText('返事'), '行きます');
  await press('返事を送る');
  expect(postToBoard).toHaveBeenCalledWith('行きます', 'a');
  expect(loadBoard).toHaveBeenCalledTimes(2);
  expect(screen.queryByLabelText('返事')).toBeNull();
});

it.each([
  ['   ', '本文を入力してください'],
  ['あ'.repeat(1001), '1000字までにしてください'],
])('空や長すぎる書き込みは送らない', async (body, message) => {
  await open();
  await fireEvent.changeText(screen.getByLabelText('書き込み'), body);
  await press('書き込む');
  expect(screen.getByText(message)).toBeTruthy();
  expect(postToBoard).not.toHaveBeenCalled();
});

it.each([
  ['badParent', '返事を付けられませんでした。開き直して確かめてください'],
  ['tooLong', '1000字までにしてください'],
  ['notAllowed', 'この操作はできません'],
  ['不明', 'できませんでした。もう一度押してください'],
])('断られたとき（%s）は、日本語で出して入力を残す', async (reason, message) => {
  jest.mocked(postToBoard).mockRejectedValue(new Error(reason));
  await open();
  await fireEvent.changeText(screen.getByLabelText('書き込み'), '元気です');
  await press('書き込む');
  expect(await screen.findByText(message)).toBeTruthy();
  expect(screen.getByLabelText('書き込み').props.value).toBe('元気です');
});

it('送れたあとの読み直しに失敗しても、送り直させない', async () => {
  jest.mocked(postToBoard).mockResolvedValue();
  await open();
  jest.mocked(loadBoard).mockRejectedValue(new Error('x'));
  await fireEvent.changeText(screen.getByLabelText('書き込み'), '元気です');
  await press('書き込む');
  expect(await screen.findByText('書き込みました。開き直すと表示されます')).toBeTruthy();
  expect(screen.getByLabelText('書き込み').props.value).toBe('');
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

it('通報するのは確かめてから。送ったら「会長に知らせました」と出る', async () => {
  jest.mocked(reportPost).mockResolvedValue();
  await open();
  await press('通報する');
  expect(screen.getByText('この書き込みを会長に通報しますか？')).toBeTruthy();
  expect(reportPost).not.toHaveBeenCalled();
  await press('通報する');
  expect(reportPost).toHaveBeenCalledWith('b');
  expect(await screen.findByText('会長に知らせました')).toBeTruthy();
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
  expect(loadBoard).toHaveBeenLastCalledWith(undefined, 't1');
  expect(await screen.findByText('古い話')).toBeTruthy();
  expect(screen.getByText('来春に集まりませんか？')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '続きを読む' })).toBeNull();
});

const yearLabel = 'ほかの卒業年を見る（会長だけ）';
const other = {
  year: 2010,
  threads: [{ ...post('z', { authorGradYear: 2010, body: '2010年の話' }), replies: [post('y', { body: '返事です' })] }],
  nextToken: null as string | null,
};
const showYear = async (year: string) => {
  await fireEvent.changeText(screen.getByLabelText(yearLabel), year);
  await press('表示');
};

it('会員には、ほかの卒業年を見る欄が出ない', async () => {
  await open();
  expect(screen.queryByLabelText(yearLabel)).toBeNull();
  expect(screen.queryByRole('button', { name: '表示' })).toBeNull();
});

it('会長には、自分の卒業年が入った欄が出る', async () => {
  as(['admins']);
  await open();
  expect(screen.getByLabelText(yearLabel).props.value).toBe('2008');
  expect(screen.getByRole('button', { name: '書き込む' })).toBeTruthy();
  // 自分の a と、他人の返事 b の両方を消せる
  expect(screen.getAllByRole('button', { name: '消す' })).toHaveLength(2);
});

it('会長がほかの年を見るときは読むだけ。戻るとまた書ける', async () => {
  as(['admins']);
  await open();
  jest.mocked(loadBoard).mockResolvedValueOnce(other);
  await showYear('２０１０');
  expect(loadBoard).toHaveBeenLastCalledWith(2010);
  expect(await screen.findByText('2010年卒の掲示板')).toBeTruthy();
  expect(screen.getByText('ほかの年の掲示板は読むだけです')).toBeTruthy();
  expect(screen.queryByLabelText('書き込み')).toBeNull();
  expect(screen.queryByRole('button', { name: '書き込む' })).toBeNull();
  expect(screen.queryByRole('button', { name: '返事を書く' })).toBeNull();
  expect(screen.queryByRole('button', { name: '通報する' })).toBeNull();
  await showYear('2008');
  expect(await screen.findByText('2008年卒の掲示板')).toBeTruthy();
  expect(screen.getByRole('button', { name: '書き込む' })).toBeTruthy();
  expect(screen.queryByText('ほかの年の掲示板は読むだけです')).toBeNull();
});

it('会長は、ほかの年の他人の書き込みも消せる', async () => {
  as(['admins']);
  jest.mocked(deleteFromBoard).mockResolvedValue();
  await open();
  jest.mocked(loadBoard).mockResolvedValueOnce(other);
  await showYear('2010');
  await screen.findByText('2010年の話');
  expect(screen.getAllByRole('button', { name: '消す' })).toHaveLength(2);
  await fireEvent.press(screen.getAllByRole('button', { name: '消す' })[0]);
  // 確かめの「消す」は先頭。返事の「消す」はその後ろ
  await fireEvent.press(screen.getAllByRole('button', { name: '消す' })[0]);
  expect(deleteFromBoard).toHaveBeenCalledWith('z');
  expect(screen.queryByText('2010年の話')).toBeNull();
});

it('会長がほかの年の続きを読むときは、同じ年を読む', async () => {
  as(['admins']);
  await open();
  jest.mocked(loadBoard)
    .mockResolvedValueOnce({ ...other, nextToken: 't2' })
    .mockResolvedValueOnce({ year: 2010, threads: [], nextToken: null });
  await showYear('2010');
  await screen.findByText('2010年の話');
  await press('続きを読む');
  expect(loadBoard).toHaveBeenLastCalledWith(2010, 't2');
});

it('書き込みが無い年は、そう出る', async () => {
  as(['admins']);
  await open();
  jest.mocked(loadBoard).mockResolvedValueOnce({ year: 1999, threads: [], nextToken: null });
  await showYear('1999');
  expect(await screen.findByText('この年の書き込みはまだありません')).toBeTruthy();
});

it('卒業年の登録が無い会長も、年を入れれば読める', async () => {
  as(['admins']);
  jest.mocked(loadBoard)
    .mockResolvedValueOnce({ year: null, threads: [], nextToken: null })
    .mockResolvedValueOnce(other);
  await render(<Board />);
  expect((await screen.findByLabelText(yearLabel)).props.value).toBe('');
  await showYear('2010');
  expect(await screen.findByText('2010年の話')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '書き込む' })).toBeNull();
});

it('年の入れ間違いと読み込みの失敗は知らせて、今の表示を残す', async () => {
  as(['admins']);
  await open();
  await showYear('abc');
  expect(screen.getByText('卒業年は西暦4桁で入れてください')).toBeTruthy();
  expect(loadBoard).toHaveBeenCalledTimes(1);
  jest.mocked(loadBoard).mockRejectedValueOnce(new Error('x'));
  await showYear('2010');
  expect(await screen.findByText('読み込めませんでした。もう一度押してください')).toBeTruthy();
  expect(screen.getByText('2008年卒の掲示板')).toBeTruthy();
});
