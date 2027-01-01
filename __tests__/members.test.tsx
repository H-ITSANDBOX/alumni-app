import { fireEvent, render, screen } from '@testing-library/react-native';
import Members from '../src/app/members';
import { getSession } from '../src/auth';
import { listPublicMembers } from '../src/members';

jest.mock('../src/auth', () => ({ getSession: jest.fn() }));
jest.mock('../src/members', () => ({ listPublicMembers: jest.fn() }));

const as = (groups: string[], signedIn = true) =>
  jest.mocked(getSession).mockResolvedValue({ signedIn, email: signedIn ? 'a@example.com' : null, groups });
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(listPublicMembers).mockResolvedValue([
    { name: '鈴木 花子', gradYear: 2010, seminar: 'OR' },
    { name: '山田 太郎', gradYear: 2008, seminar: '品質管理' },
  ]);
});

it('承認された人には、名前とゼミが卒業年ごとに出る', async () => {
  as(['members']);
  await render(<Members />);
  expect(await screen.findByText('2010年卒')).toBeTruthy();
  expect(screen.getByText('2008年卒')).toBeTruthy();
  expect(screen.getByText('山田 太郎（品質管理）')).toBeTruthy();
  expect(getSession).toHaveBeenCalledWith(true);
});

it('卒業年を入れると、その年の人だけになる（全角でもよい）', async () => {
  as(['members']);
  await render(<Members />);
  await screen.findByText('2010年卒');
  await fireEvent.changeText(screen.getByLabelText('卒業年で絞り込む'), '２００８');
  expect(screen.getByText('山田 太郎（品質管理）')).toBeTruthy();
  expect(screen.queryByText('鈴木 花子（OR）')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('卒業年で絞り込む'), '1999');
  expect(screen.getByText('この年の会員は、まだいません')).toBeTruthy();
});

it('ログインしていない人には、案内とログインへのリンクだけが出る', async () => {
  as([], false);
  await render(<Members />);
  expect(await screen.findByText('会員の一覧は、承認された卒業生だけが見られます')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'ログイン' })).toBeTruthy();
  expect(listPublicMembers).not.toHaveBeenCalled();
});

it('承認待ちの人には、待つ案内が出る', async () => {
  as([]);
  await render(<Members />);
  expect(await screen.findByText('同窓会の承認をお待ちください')).toBeTruthy();
  expect(listPublicMembers).not.toHaveBeenCalled();
});

it('公開している人がいなければ、そう出る', async () => {
  as(['admins']);
  jest.mocked(listPublicMembers).mockResolvedValue([]);
  await render(<Members />);
  expect(await screen.findByText('まだ公開している会員はいません')).toBeTruthy();
});

it('名前の下に近況と更新日が出る。近況が無い人には出ない', async () => {
  as(['members']);
  jest.mocked(listPublicMembers).mockResolvedValue([
    { name: '鈴木 花子', gradYear: 2008, seminar: 'OR', note: '来春に帰省します', noteUpdatedAt: '2026-12-20T03:00:00.000Z' },
    { name: '山田 太郎', gradYear: 2008, seminar: '品質管理', note: null, noteUpdatedAt: null },
  ]);
  await render(<Members />);
  expect(await screen.findByText('「来春に帰省します」')).toBeTruthy();
  // 日付は別の行にして、途中で折り返さないようにする
  expect(screen.getByText('2026年12月20日 更新')).toBeTruthy();
  expect(screen.getAllByText(/「/)).toHaveLength(1);
});

it('卒業年の掲示板へのリンクが出る', async () => {
  as(['members']);
  await render(<Members />);
  expect(await screen.findByRole('link', { name: '卒業年の掲示板へ' })).toBeTruthy();
});
