import { confirmSignIn, fetchAuthSession, signIn, signOut } from 'aws-amplify/auth';

// 管理画面のログインは、必ずこのファイルの関数を使う
export type AdminStatus = 'signedOut' | 'notAdmin' | 'admin';

export async function getAdminStatus(): Promise<AdminStatus> {
  const session = await fetchAuthSession();
  const token = session.tokens?.accessToken;
  if (!token) {
    return 'signedOut';
  }
  const groups = token.payload['cognito:groups'];
  return Array.isArray(groups) && groups.includes('admins') ? 'admin' : 'notAdmin';
}

// 'newPassword' は「会長が作ったユーザーで初めてログインしたので、新しいパスワードを決める必要がある」
export async function login(email: string, password: string): Promise<'done' | 'newPassword'> {
  const res = await signIn({ username: email, password });
  if (res.nextStep.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
    return 'newPassword';
  }
  if (!res.isSignedIn) {
    throw new Error(`ログインを続けられません（${res.nextStep.signInStep}）`);
  }
  return 'done';
}

export async function setNewPassword(newPassword: string): Promise<void> {
  const res = await confirmSignIn({ challengeResponse: newPassword });
  if (!res.isSignedIn) {
    throw new Error(`ログインを続けられません（${res.nextStep.signInStep}）`);
  }
}

export async function logout(): Promise<void> {
  await signOut();
}
