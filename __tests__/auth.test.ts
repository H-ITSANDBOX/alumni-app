import { confirmSignUp, fetchAuthSession, resendSignUpCode, signIn, signUp } from 'aws-amplify/auth';
import { authErrorMessage, confirmRegistration, getSession, login, logout, resendCode, startRegistration } from '../src/auth';
import { getDraft, setDraft } from '../src/boardDraft';

jest.mock('aws-amplify/auth', () => ({
  confirmSignIn: jest.fn(), confirmSignUp: jest.fn(), fetchAuthSession: jest.fn(),
  resendSignUpCode: jest.fn(), signIn: jest.fn(), signOut: jest.fn(), signUp: jest.fn(),
}));
beforeEach(() => jest.resetAllMocks());
const named = (name: string) => Object.assign(new Error('x'), { name });

it('登録を始めると、確認コードの段階に進む', async () => {
  jest.mocked(signUp).mockResolvedValue({ isSignUpComplete: false, nextStep: { signUpStep: 'CONFIRM_SIGN_UP' } } as never);
  expect(await startRegistration(' a@example.com ', 'Pw1!aaaa')).toBe('needCode');
  expect(signUp).toHaveBeenCalledWith({
    username: 'a@example.com', password: 'Pw1!aaaa', options: { userAttributes: { email: 'a@example.com' } },
  });
});

it('確認コードは、全角や空白が混ざっていても送れる', async () => {
  await confirmRegistration(' a@example.com', ' １２３４５６ ');
  expect(confirmSignUp).toHaveBeenCalledWith({ username: 'a@example.com', confirmationCode: '123456' });
  await resendCode('a@example.com ');
  expect(resendSignUpCode).toHaveBeenCalledWith({ username: 'a@example.com' });
});

it('確認コードがまだの人のログインは needCode になる', async () => {
  jest.mocked(signIn).mockResolvedValueOnce({ isSignedIn: false, nextStep: { signInStep: 'CONFIRM_SIGN_UP' } } as never);
  expect(await login('a@example.com', 'p')).toBe('needCode');
  jest.mocked(signIn).mockRejectedValueOnce(named('UserNotConfirmedException'));
  expect(await login('a@example.com', 'p')).toBe('needCode');
});

it('ログイン情報から、メールとグループを取り出す', async () => {
  jest.mocked(fetchAuthSession).mockResolvedValue({
    tokens: { accessToken: { payload: { 'cognito:groups': ['members'] } }, idToken: { payload: { email: 'a@example.com' } } },
  } as never);
  expect(await getSession(true)).toEqual({ signedIn: true, email: 'a@example.com', groups: ['members'] });
  expect(fetchAuthSession).toHaveBeenCalledWith({ forceRefresh: true });
  jest.mocked(fetchAuthSession).mockResolvedValue({} as never);
  expect(await getSession()).toEqual({ signedIn: false, email: null, groups: [] });
});

it.each([
  ['UsernameExistsException', 'このメールアドレスは登録済みです。ログインしてください'],
  ['InvalidPasswordException', 'パスワードは8文字以上で、大文字・小文字・数字・記号を入れてください'],
  ['CodeMismatchException', '確認コードが違います'],
  ['ExpiredCodeException', '確認コードの期限が切れています。「確認コードを送り直す」を押してください'],
  ['NotAuthorizedException', 'メールアドレスかパスワードが違います'],
  ['UserNotFoundException', 'メールアドレスかパスワードが違います'],
  ['Whatever', 'うまくいきませんでした。時間をおいてもう一度お試しください'],
])('%s を日本語にする', (name, message) => expect(authErrorMessage(named(name))).toBe(message));

it('スマホのアプリでは、専用の部品が要らない方式でログインする（Expo Go に部品が無いため）', async () => {
  jest.mocked(signIn).mockResolvedValue({ isSignedIn: true, nextStep: { signInStep: 'DONE' } } as never);
  await login('a@example.com', 'p');
  expect(signIn).toHaveBeenCalledWith({
    username: 'a@example.com',
    password: 'p',
    options: { authFlowType: 'USER_PASSWORD_AUTH' },
  });
});

it('Web とパソコンの確認では、今までどおりパスワードを送らない方式を使う', () => {
  // テストはスマホとして動くので、Web 用のファイルを直接読む
  expect(jest.requireActual('../src/loginOptions.ts').LOGIN_OPTIONS).toBeUndefined();
  expect(jest.requireActual('../src/loginOptions.native.ts').LOGIN_OPTIONS).toEqual({ authFlowType: 'USER_PASSWORD_AUTH' });
});

it('ログアウトすると、同じ端末の次の人に見えないよう、掲示板の書きかけを消す', async () => {
  setDraft('途中まで');
  await logout();
  expect(getDraft()).toBe('');
});
