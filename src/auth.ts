import {
  confirmResetPassword,
  confirmSignIn,
  confirmSignUp,
  fetchAuthSession,
  resendSignUpCode,
  resetPassword,
  signIn,
  signOut,
  signUp,
} from 'aws-amplify/auth';
import { clearBoardDraft } from './boardDraft';
import { LOGIN_OPTIONS } from './loginOptions';

// 登録とログインは、必ずこのファイルの関数を使う
export type AdminStatus = 'signedOut' | 'notAdmin' | 'admin';
export type Session = { signedIn: boolean; email: string | null; groups: string[] };

// forceRefresh を true にすると、ログイン情報を取り直す（承認された直後でも、新しいグループが分かる）
export async function getSession(forceRefresh = false): Promise<Session> {
  const { tokens } = await fetchAuthSession({ forceRefresh });
  if (!tokens?.accessToken) {
    return { signedIn: false, email: null, groups: [] };
  }
  const groups = tokens.accessToken.payload['cognito:groups'];
  const email = tokens.idToken?.payload.email;
  return {
    signedIn: true,
    email: typeof email === 'string' ? email : null,
    groups: Array.isArray(groups) ? groups.map(String) : [],
  };
}

export async function getAdminStatus(): Promise<AdminStatus> {
  const { signedIn, groups } = await getSession();
  if (!signedIn) return 'signedOut';
  return groups.includes('admins') ? 'admin' : 'notAdmin';
}

export async function startRegistration(email: string, password: string): Promise<'needCode' | 'done'> {
  const username = email.trim();
  const res = await signUp({ username, password, options: { userAttributes: { email: username } } });
  return res.isSignUpComplete ? 'done' : 'needCode';
}

export async function confirmRegistration(email: string, code: string): Promise<void> {
  await confirmSignUp({ username: email.trim(), confirmationCode: code.normalize('NFKC').trim() });
}

export async function resendCode(email: string): Promise<void> {
  await resendSignUpCode({ username: email.trim() });
}

// 'newPassword' は「会長が作ったユーザーで初めてログインしたので、新しいパスワードを決める必要がある」
// 'needCode' は「登録の途中で、メールの確認コードをまだ入れていない」
export async function login(email: string, password: string): Promise<'done' | 'newPassword' | 'needCode'> {
  try {
    // ログインの方式は、スマホのアプリと Web で違う（loginOptions.ts と loginOptions.native.ts）
    const options = LOGIN_OPTIONS;
    const res = await signIn({ username: email.trim(), password, ...(options ? { options } : {}) });
    const step = res.nextStep.signInStep;
    if (step === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') return 'newPassword';
    if (step === 'CONFIRM_SIGN_UP') return 'needCode';
    if (!res.isSignedIn) {
      throw new Error(`ログインを続けられません（${step}）`);
    }
    return 'done';
  } catch (e) {
    if (e instanceof Error && e.name === 'UserNotConfirmedException') return 'needCode';
    throw e;
  }
}

export async function setNewPassword(newPassword: string): Promise<void> {
  const res = await confirmSignIn({ challengeResponse: newPassword });
  if (!res.isSignedIn) {
    throw new Error(`ログインを続けられません（${res.nextStep.signInStep}）`);
  }
}

// パスワードを忘れたとき：確認コードをメールで送り、そのコードで新しいパスワードに変える
export async function requestPasswordReset(email: string): Promise<void> {
  await resetPassword({ username: email.trim() });
}

export async function confirmPasswordReset(email: string, code: string, newPassword: string): Promise<void> {
  await confirmResetPassword({
    username: email.trim(),
    confirmationCode: code.normalize('NFKC').trim(),
    newPassword,
  });
}

export async function logout(): Promise<void> {
  clearBoardDraft();
  await signOut();
}

const WRONG_LOGIN = 'メールアドレスかパスワードが違います';
const AUTH_ERRORS: Record<string, string> = {
  UsernameExistsException: 'このメールアドレスは登録済みです。ログインしてください',
  InvalidPasswordException: 'パスワードは8文字以上で、大文字・小文字・数字・記号を入れてください',
  CodeMismatchException: '確認コードが違います',
  ExpiredCodeException: '確認コードの期限が切れています。「確認コードを送り直す」を押してください',
  NotAuthorizedException: WRONG_LOGIN,
  UserNotFoundException: WRONG_LOGIN,
};

// ログインの裏側のエラーを、画面に出す日本語にする
export function authErrorMessage(e: unknown): string {
  const name = e instanceof Error ? e.name : '';
  return AUTH_ERRORS[name] ?? 'うまくいきませんでした。時間をおいてもう一度お試しください';
}
