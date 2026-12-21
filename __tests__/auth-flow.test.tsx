import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import Login from '../src/app/login';
import Register from '../src/app/register';
import { confirmRegistration, getSession, login, resendCode, startRegistration } from '../src/auth';
import { saveMyMember } from '../src/members';

jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), router: { replace: jest.fn() } }));
jest.mock('../src/auth', () => ({
  authErrorMessage: jest.requireActual('../src/auth').authErrorMessage,
  startRegistration: jest.fn(), confirmRegistration: jest.fn(), resendCode: jest.fn(),
  login: jest.fn(), setNewPassword: jest.fn(), getSession: jest.fn(),
}));
jest.mock('../src/members', () => ({ saveMyMember: jest.fn() }));

const signedOut = { signedIn: false, email: null, groups: [] };
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getSession).mockResolvedValue(signedOut);
});
const type = (label: string, v: string) => fireEvent.changeText(screen.getByLabelText(label), v);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

async function registerUntilProfile() {
  jest.mocked(startRegistration).mockResolvedValue('needCode');
  jest.mocked(login).mockResolvedValue('done');
  await render(<Register />);
  await screen.findByLabelText('メールアドレス');
  await type('メールアドレス', 'a@example.com');
  await type('パスワード', 'Pw1!aaaa');
  await press('次へ');
  await screen.findByLabelText('確認コード');
  await type('確認コード', '123456');
  await press('確認する');
  await screen.findByLabelText('名前');
}

it('登録：メール → 確認コード → 自分の情報 → 承認待ち', async () => {
  await registerUntilProfile();
  expect(startRegistration).toHaveBeenCalledWith('a@example.com', 'Pw1!aaaa');
  expect(confirmRegistration).toHaveBeenCalledWith('a@example.com', '123456');
  expect(login).toHaveBeenCalledWith('a@example.com', 'Pw1!aaaa');
  await type('名前', '山田 太郎');
  await type('卒業年（西暦）', '2008');
  await type('卒業研究室（ゼミ）', '品質管理');
  await fireEvent.press(screen.getByRole('checkbox'));
  await type('知らせてもよい連絡先（なくてもかまいません）', 'LINE:yamada');
  await press('登録する');
  expect(await screen.findByText('登録しました。会長の承認をお待ちください')).toBeTruthy();
  expect(saveMyMember).toHaveBeenCalledWith(
    { name: '山田 太郎', gradYear: '2008', seminar: '品質管理', isPublic: true, shareContacts: 'LINE:yamada' },
    'a@example.com',
  );
});

it('公開は、本人が選ばないかぎり「しない」', async () => {
  await registerUntilProfile();
  expect(screen.getByRole('checkbox', { checked: false })).toBeTruthy();
});

it('卒業年が正しくなければ、保存せずに案内が出る', async () => {
  await registerUntilProfile();
  await type('名前', '山田 太郎');
  await type('卒業年（西暦）', '平成20');
  await press('登録する');
  expect(await screen.findByText('卒業年は西暦の数字で入れてください（例：2008）')).toBeTruthy();
  expect(saveMyMember).not.toHaveBeenCalled();
});

it('登録済みのメールなら、ログインを案内する', async () => {
  jest.mocked(startRegistration).mockRejectedValue(Object.assign(new Error('x'), { name: 'UsernameExistsException' }));
  await render(<Register />);
  await screen.findByLabelText('メールアドレス');
  await press('次へ');
  expect(await screen.findByText('このメールアドレスは登録済みです。ログインしてください')).toBeTruthy();
});

it('ログイン中の人が登録を開くと、自分の情報へ進む', async () => {
  jest.mocked(getSession).mockResolvedValue({ signedIn: true, email: 'a@example.com', groups: [] });
  await render(<Register />);
  expect(router.replace).toHaveBeenCalledWith('/me');
});

it('ログイン時に未確認なら確認コードの画面に進む', async () => {
  jest.mocked(login).mockResolvedValueOnce('needCode').mockResolvedValueOnce('done');
  await render(<Login />);
  await screen.findByLabelText('メールアドレス');
  await type('メールアドレス', 'a@example.com');
  await type('パスワード', 'Pw1!aaaa');
  await press('ログイン');
  await screen.findByLabelText('確認コード');
  await press('確認コードを送り直す');
  expect(resendCode).toHaveBeenCalledWith('a@example.com');
  expect(await screen.findByText('確認コードを送りました。メールを見てください')).toBeTruthy();
  jest.mocked(getSession).mockResolvedValue({ signedIn: true, email: 'a@example.com', groups: [] });
  await type('確認コード', '123456');
  await press('確認する');
  expect(router.replace).toHaveBeenCalledWith('/me');
});

it('会長がログインすると、管理画面へ進む', async () => {
  jest.mocked(login).mockResolvedValue('done');
  await render(<Login />);
  await screen.findByLabelText('メールアドレス');
  jest.mocked(getSession).mockResolvedValue({ signedIn: true, email: 'k@example.com', groups: ['admins'] });
  await press('ログイン');
  expect(router.replace).toHaveBeenCalledWith('/admin');
});
