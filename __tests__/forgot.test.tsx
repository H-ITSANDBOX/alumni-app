import { fireEvent, render, screen } from '@testing-library/react-native';
import Forgot from '../src/app/forgot';
import Login from '../src/app/login';
import { confirmPasswordReset, getSession, requestPasswordReset } from '../src/auth';

jest.mock('../src/auth', () => ({
  authErrorMessage: jest.requireActual('../src/auth').authErrorMessage,
  requestPasswordReset: jest.fn(), confirmPasswordReset: jest.fn(), getSession: jest.fn(),
}));
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getSession).mockResolvedValue({ signedIn: false, email: null, groups: [] });
});
const type = (label: string, v: string) => fireEvent.changeText(screen.getByLabelText(label), v);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

it('ログインの画面から、パスワードを忘れた方のページへ行ける', async () => {
  await render(<Login />);
  expect(screen.getByRole('link', { name: 'パスワードを忘れた方' })).toBeTruthy();
});

it('メールに届いた確認コードで、新しいパスワードに変えられる', async () => {
  await render(<Forgot />);
  await type('メールアドレス', 'a@example.com');
  await press('確認コードを送る');
  expect(requestPasswordReset).toHaveBeenCalledWith('a@example.com');
  await screen.findByLabelText('確認コード');
  jest.mocked(confirmPasswordReset).mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'CodeMismatchException' }));
  await type('確認コード', '000000');
  await type('新しいパスワード', 'New1!aaaa');
  await press('パスワードを変える');
  expect(await screen.findByText('確認コードが違います')).toBeTruthy();
  await type('確認コード', '123456');
  await press('パスワードを変える');
  expect(await screen.findByText('パスワードを変えました。新しいパスワードでログインしてください')).toBeTruthy();
  expect(confirmPasswordReset).toHaveBeenLastCalledWith('a@example.com', '123456', 'New1!aaaa');
});
