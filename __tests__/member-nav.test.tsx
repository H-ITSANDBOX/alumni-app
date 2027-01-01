import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Platform, StyleSheet } from 'react-native';
import Admin from '../src/app/admin/index';
import BoardEntrance from '../src/app/board';
import BoardWrite from '../src/app/board-write';
import BoardYear from '../src/app/board-year';
import Me from '../src/app/me';
import Members from '../src/app/members';
import { getAdminStatus, getSession } from '../src/auth';
import { getMyMember, saveMyMember, type MyMember } from '../src/members';
import { loadBoardAccess, type BoardAccess } from '../src/boardAccess';
import { MemberNav } from '../src/components/MemberNav';
import { memberNavItems } from '../src/memberNav';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => undefined,
}));
jest.mock('../src/boardAccess', () => ({ loadBoardAccess: jest.fn() }));
jest.mock('../src/auth', () => ({ getSession: jest.fn(), getAdminStatus: jest.fn(), logout: jest.fn() }));
jest.mock('../src/members', () => ({ listPublicMembers: jest.fn(), getMyMember: jest.fn(), saveMyMember: jest.fn() }));

const ok = (isAdmin: boolean): BoardAccess => ({ kind: 'ok', viewer: { isAdmin, ownYear: 2008 } });
const keys = (access: BoardAccess) => memberNavItems(access).map((i) => i.key);
const item = (name: string) => screen.getByRole('link', { name });

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(loadBoardAccess).mockResolvedValue(ok(false));
});

it('承認待ち・未ログインには出さない', () => {
  expect(memberNavItems({ kind: 'waiting' })).toEqual([]);
  expect(memberNavItems({ kind: 'signedOut' })).toEqual([]);
});

it('承認された会員には管理画面を出さない', () => {
  expect(keys(ok(false))).toEqual(['board', 'members', 'notices', 'me']);
});

it('会長には管理画面も出す', () => {
  expect(keys(ok(true)).at(-1)).toBe('admin');
});

it('今いる画面が分かる（太字と上の線）', async () => {
  await render(<MemberNav current="members" />);
  expect((await screen.findByRole('link', { name: '会員の一覧' })).props.accessibilityState.selected).toBe(true);
  expect(item('掲示板').props.accessibilityState.selected).toBe(false);
  const look = (name: string) => StyleSheet.flatten(item(name).props.style);
  expect(look('会員の一覧').borderTopColor).not.toBe(look('掲示板').borderTopColor);
  expect(StyleSheet.flatten(screen.getByText('会員の一覧').props.style).fontWeight).toBe('900');
});

it('承認された直後でも出るように、ログイン情報を取り直して確かめる', async () => {
  await render(<MemberNav current="board" />);
  expect(await screen.findByRole('link', { name: '掲示板' })).toBeTruthy();
  expect(loadBoardAccess).toHaveBeenCalledWith(true);
});

it('確かめられないときは何も出さない', async () => {
  jest.mocked(loadBoardAccess).mockRejectedValue(new Error('通信できない'));
  await render(<MemberNav current="board" />);
  expect(screen.queryByTestId('member-nav')).toBeNull();
});

it('ネイティブでも描ける', async () => {
  Platform.OS = 'ios';
  await render(<MemberNav current="me" />);
  expect(await screen.findByTestId('member-nav')).toBeTruthy();
});

it.each([
  ['掲示板の入口', BoardEntrance, '掲示板'],
  ['各年の掲示板', BoardYear, '掲示板'],
  ['掲示板に書く', BoardWrite, '掲示板'],
  ['会員の一覧', Members, '会員の一覧'],
  ['自分の情報', Me, '自分の情報'],
  ['管理画面', Admin, '管理画面'],
])('%sの下にメニューを置く', async (_, Screen, current) => {
  jest.mocked(loadBoardAccess).mockResolvedValue(ok(true));
  // 画面の中身は読み込み中のままでよい
  jest.mocked(getSession).mockReturnValue(new Promise(() => undefined));
  jest.mocked(getAdminStatus).mockResolvedValue('notAdmin');
  await render(<Screen />);
  await screen.findByTestId('member-nav');
  expect(item(current).props.accessibilityState.selected).toBe(true);
});

it('自分の情報を直して承認待ちに変わったら、下のメニューを消す', async () => {
  const member: MyMember = {
    id: 'm1', name: '山田 太郎', gradYear: 2008, seminar: '品質管理', email: 'a@example.com',
    isPublic: true, shareContacts: '', status: 'approved', note: '', noteUpdatedAt: null, boardMail: true,
  };
  let access = ok(false);
  jest.mocked(loadBoardAccess).mockImplementation(async () => access);
  jest.mocked(getSession).mockResolvedValue({ signedIn: true, email: 'a@example.com', groups: ['members'] });
  jest.mocked(getMyMember).mockResolvedValue(member);
  jest.mocked(saveMyMember).mockImplementation(async () => {
    access = { kind: 'waiting' };
    return { ...member, seminar: 'OR', status: 'pending' };
  });
  await render(<Me />);
  await screen.findByText('承認されています');
  expect(await screen.findByTestId('member-nav')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('卒業研究室（ゼミ）'), 'OR');
  await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
  expect(await screen.findByText('同窓会の承認をお待ちください')).toBeTruthy();
  await waitFor(() => expect(screen.queryByTestId('member-nav')).toBeNull());
});

it('承認待ちの人には「承認をお待ちください」が出て、下のメニューは出ない', async () => {
  jest.mocked(loadBoardAccess).mockResolvedValue({ kind: 'waiting' });
  jest.mocked(getSession).mockResolvedValue({ signedIn: true, email: 'a@example.com', groups: [] });
  await render(<Members />);
  expect(await screen.findByText('同窓会の承認をお待ちください')).toBeTruthy();
  expect(screen.queryByTestId('member-nav')).toBeNull();
});
