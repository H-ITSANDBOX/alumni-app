import { router } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { getSession } from '../auth';
import { LoginForm } from '../components/LoginForm';
import { PublicPage } from '../components/PublicPage';

export default function Login() {
  // ログイン済みなら、会長は管理画面へ、ほかの人は自分の情報へ進む
  const goNext = useCallback(async () => {
    const { signedIn, groups } = await getSession();
    if (signedIn) router.replace(groups.includes('admins') ? '/admin' : '/me');
  }, []);
  useEffect(() => {
    goNext().catch(() => undefined);
  }, [goNext]);

  return (
    <PublicPage page="login">
      <LoginForm onDone={goNext} />
    </PublicPage>
  );
}
