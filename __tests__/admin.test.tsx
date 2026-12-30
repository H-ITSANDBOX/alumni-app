import { fireEvent, render, screen } from '@testing-library/react-native';
import Admin from '../src/app/admin/index';
import { getAdminStatus, login, setNewPassword } from '../src/auth';
import { deleteNotice, listNotices, saveNotice, type Notice } from '../src/notices';

jest.mock('../src/auth', () => ({
  authErrorMessage: jest.fn(),
  getAdminStatus: jest.fn(),
  login: jest.fn(),
  setNewPassword: jest.fn(),
  logout: jest.fn(),
}));
jest.mock('../src/notices', () => ({
  ...jest.requireActual('../src/notices'),
  listNotices: jest.fn(),
  saveNotice: jest.fn(),
  deleteNotice: jest.fn(),
}));
// ほかの4つの部品は admin-sections.test.tsx で確かめる
jest.mock('../src/admin/ApprovalSection', () => {
  const { Text } = jest.requireActual('react-native');
  return { ApprovalSection: () => <Text>登録の承認の欄</Text> };
});
jest.mock('../src/admin/InquirySection', () => ({ InquirySection: () => null }));
jest.mock('../src/admin/ReportSection', () => {
  const { Text } = jest.requireActual('react-native');
  return { ReportSection: () => <Text>通報の欄</Text> };
});
jest.mock('../src/admin/SiteTextSection', () => ({ SiteTextSection: () => null }));

const notice: Notice = { id: 'n1', title: '総会のお知らせ', body: '本文', publishedAt: '2026-12-01T00:00:00.000Z' };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(listNotices).mockResolvedValue([notice]);
});

it('ログインしていないと、ログインの入力欄だけが出る', async () => {
  jest.mocked(getAdminStatus).mockResolvedValue('signedOut');
  await render(<Admin />);
  expect(await screen.findByLabelText('メールアドレス')).toBeTruthy();
  expect(screen.getByLabelText('パスワード')).toBeTruthy();
  expect(screen.queryByText('総会のお知らせ')).toBeNull();
});

it('初めてのログインでは、新しいパスワードを決める欄が出る', async () => {
  jest.mocked(getAdminStatus).mockResolvedValue('signedOut');
  jest.mocked(login).mockResolvedValue('newPassword');
  await render(<Admin />);
  await fireEvent.changeText(await screen.findByLabelText('メールアドレス'), 'kaicho@example.com');
  await fireEvent.changeText(screen.getByLabelText('パスワード'), 'temp');
  await fireEvent.press(screen.getByRole('button', { name: 'ログイン' }));
  expect(await screen.findByLabelText('新しいパスワード')).toBeTruthy();
  jest.mocked(setNewPassword).mockResolvedValue();
  jest.mocked(getAdminStatus).mockResolvedValue('admin');
  await fireEvent.changeText(screen.getByLabelText('新しいパスワード'), 'NewPass123!');
  await fireEvent.press(screen.getByRole('button', { name: 'パスワードを決める' }));
  expect(await screen.findByText('総会のお知らせ')).toBeTruthy();
  expect(setNewPassword).toHaveBeenCalledWith('NewPass123!');
});

it('admins でないユーザーには案内が出て、編集できない', async () => {
  jest.mocked(getAdminStatus).mockResolvedValue('notAdmin');
  await render(<Admin />);
  expect(await screen.findByText('このアカウントには管理の権限がありません')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '保存する' })).toBeNull();
});

it('通報は、会員が増えても埋もれないように、登録の承認より上に出る', async () => {
  jest.mocked(getAdminStatus).mockResolvedValue('admin');
  await render(<Admin />);
  await screen.findByText('総会のお知らせ');
  const shown = JSON.stringify(screen.toJSON());
  expect(shown.indexOf('通報の欄')).toBeGreaterThan(-1);
  expect(shown.indexOf('通報の欄')).toBeLessThan(shown.indexOf('登録の承認の欄'));
});

it('題名か本文が空だと保存できず案内が出る', async () => {
  jest.mocked(getAdminStatus).mockResolvedValue('admin');
  await render(<Admin />);
  await fireEvent.changeText(await screen.findByLabelText('題名'), '題名だけ');
  await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
  expect(await screen.findByText('題名と本文を入れてください')).toBeTruthy();
  expect(saveNotice).not.toHaveBeenCalled();
});

it('題名と本文を入れると保存され、一覧が読み直される', async () => {
  jest.mocked(getAdminStatus).mockResolvedValue('admin');
  jest.mocked(saveNotice).mockResolvedValue({ ...notice, id: 'n2', title: '新年会' });
  await render(<Admin />);
  await fireEvent.changeText(await screen.findByLabelText('題名'), '新年会');
  await fireEvent.changeText(screen.getByLabelText('本文'), '1月にオンラインで');
  await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
  expect(await screen.findByText('保存しました')).toBeTruthy();
  expect(saveNotice).toHaveBeenCalledWith(expect.objectContaining({ title: '新年会', body: '1月にオンラインで' }));
  expect(listNotices).toHaveBeenCalledTimes(2);
});

it('削除は「本当に消しますか？」の確認を経てから deleteNotice を呼ぶ', async () => {
  jest.mocked(getAdminStatus).mockResolvedValue('admin');
  jest.mocked(deleteNotice).mockResolvedValue();
  await render(<Admin />);
  await fireEvent.press(await screen.findByRole('button', { name: '総会のお知らせ を消す' }));
  expect(screen.getByText('本当に消しますか？')).toBeTruthy();
  expect(deleteNotice).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: '消す' }));
  await screen.findByText('消しました');
  expect(deleteNotice).toHaveBeenCalledWith('n1');
});
