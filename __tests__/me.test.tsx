import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import Me from '../src/app/me';
import { getSession, logout } from '../src/auth';
import { deleteMyRegistration, getMyMember, saveMyMember, type MyMember } from '../src/members';

jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), router: { replace: jest.fn() } }));
jest.mock('../src/auth', () => ({ getSession: jest.fn(), logout: jest.fn() }));
jest.mock('../src/members', () => ({ getMyMember: jest.fn(), saveMyMember: jest.fn(), deleteMyRegistration: jest.fn() }));

const me: MyMember = {
  id: 'm1', name: '山田 太郎', gradYear: 2008, seminar: '品質管理', email: 'a@example.com',
  isPublic: true, shareContacts: '', status: 'pending', note: '', noteUpdatedAt: null, boardMail: true,
};
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(logout).mockResolvedValue();
  jest.mocked(getSession).mockResolvedValue({ signedIn: true, email: 'a@example.com', groups: [] });
  jest.mocked(getMyMember).mockResolvedValue(me);
});
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

it('自分の情報の画面はログイン情報を取り直してから状態を出す', async () => {
  await render(<Me />);
  expect(await screen.findByText('会長の承認をお待ちください')).toBeTruthy();
  expect(getSession).toHaveBeenCalledWith(true);
  expect(jest.mocked(getSession).mock.invocationCallOrder[0]).toBeLessThan(
    jest.mocked(getMyMember).mock.invocationCallOrder[0],
  );
});

it('承認済みなら、会員の一覧へのリンクが出る', async () => {
  jest.mocked(getMyMember).mockResolvedValue({ ...me, status: 'approved' });
  await render(<Me />);
  expect(await screen.findByRole('link', { name: '会員の一覧を見る' })).toBeTruthy();
});

it('却下なら、問い合わせの案内が出る', async () => {
  jest.mocked(getMyMember).mockResolvedValue({ ...me, status: 'rejected' });
  await render(<Me />);
  expect(await screen.findByText('承認されませんでした。お心当たりがない場合は、問い合わせからご連絡ください')).toBeTruthy();
});

it('ログインしていなければ、ログインへのリンクだけが出る', async () => {
  jest.mocked(getSession).mockResolvedValue({ signedIn: false, email: null, groups: [] });
  await render(<Me />);
  expect(await screen.findByRole('link', { name: 'ログイン' })).toBeTruthy();
  expect(getMyMember).not.toHaveBeenCalled();
});

it('自分の情報がまだ無い人には、登録の欄が出る', async () => {
  jest.mocked(getMyMember).mockResolvedValue(null);
  await render(<Me />);
  expect(await screen.findByRole('button', { name: '登録する' })).toBeTruthy();
  expect(screen.queryByText('会長の承認をお待ちください')).toBeNull();
});

it('今の内容が入った欄で直して保存できる', async () => {
  jest.mocked(saveMyMember).mockResolvedValue({ ...me, seminar: 'OR' });
  await render(<Me />);
  expect((await screen.findByLabelText('卒業年（西暦）')).props.value).toBe('2008');
  await fireEvent.changeText(screen.getByLabelText('卒業研究室（ゼミ）'), 'OR');
  await press('保存する');
  expect(await screen.findByText('保存しました')).toBeTruthy();
  expect(saveMyMember).toHaveBeenCalledWith(expect.objectContaining({ gradYear: '2008', seminar: 'OR' }));
});

it('登録を消すのは、確認を経てから。消したらトップへ戻る', async () => {
  jest.mocked(deleteMyRegistration).mockResolvedValue('done');
  await render(<Me />);
  await screen.findByRole('button', { name: '登録を消す' });
  await press('登録を消す');
  expect(screen.getByText('本当に消しますか？登録した情報はすべて消えます')).toBeTruthy();
  expect(deleteMyRegistration).not.toHaveBeenCalled();
  await press('消す');
  expect(logout).toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/');
});

it('会長のアカウントは消せない', async () => {
  jest.mocked(deleteMyRegistration).mockResolvedValue('admin');
  await render(<Me />);
  await screen.findByRole('button', { name: '登録を消す' });
  await press('登録を消す');
  await press('消す');
  expect(await screen.findByText('会長のアカウントは消せません')).toBeTruthy();
  expect(router.replace).not.toHaveBeenCalled();
});

it('承認済みの人には、名前などを変えると承認し直しになると知らせ、保存後は承認待ちに変わる', async () => {
  jest.mocked(getMyMember).mockResolvedValue({ ...me, status: 'approved' });
  jest.mocked(saveMyMember).mockResolvedValue({ ...me, name: '鈴木', status: 'pending' });
  await render(<Me />);
  expect(await screen.findByText('名前・卒業年・ゼミを変えると、もう一度会長の承認が必要になります')).toBeTruthy();
  await press('保存する');
  expect(await screen.findByText('会長の承認をお待ちください')).toBeTruthy();
});
