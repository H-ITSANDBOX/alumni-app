import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { authErrorMessage, getSession, login, startRegistration } from '../auth';
import { CodeForm } from '../components/CodeForm';
import { ProfileForm } from '../components/ProfileForm';
import { PublicPage } from '../components/PublicPage';
import { Button, Field, TextLink, ui } from '../components/ui';

export default function Register() {
  const [step, setStep] = useState<'account' | 'code' | 'profile' | 'done'>('account');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // ログイン中の人は、自分の情報の画面で続きができる
  useEffect(() => {
    getSession()
      .then(({ signedIn }) => {
        if (signedIn) router.replace('/me');
      })
      .catch(() => undefined);
  }, []);

  const enter = async () => {
    const result = await login(email, password);
    if (result !== 'done') throw new Error('ログインを続けられません');
    setStep('profile');
  };

  const start = async () => {
    setBusy(true);
    setMessage('');
    try {
      if ((await startRegistration(email, password)) === 'needCode') setStep('code');
      else await enter();
    } catch (e) {
      setMessage(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (step === 'done') {
    return (
      <PublicPage page="register">
        <Text style={ui.body}>登録しました。会長の承認をお待ちください</Text>
        <TextLink href="/me" label="自分の情報を見る" />
      </PublicPage>
    );
  }
  if (step === 'profile') {
    return (
      <PublicPage page="register">
        <Text style={ui.body}>あと少しです。同窓会に知らせる内容を入れてください。</Text>
        <ProfileForm member={null} onSaved={() => setStep('done')} />
      </PublicPage>
    );
  }
  if (step === 'code') {
    return (
      <PublicPage page="register">
        <CodeForm email={email} onConfirmed={enter} />
      </PublicPage>
    );
  }
  return (
    <PublicPage page="register">
      <Text style={ui.body}>卒業生は全員が会員です。</Text>
      <Field label="メールアドレス" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field
        label="パスワード"
        hint="8文字以上で、大文字・小文字・数字・記号を入れてください"
        value={password}
        onChangeText={setPassword}
        secure
      />
      <Button label="次へ" onPress={start} disabled={busy} />
      {message ? <Text style={ui.error}>{message}</Text> : null}
      <TextLink href="/login" label="登録済みの方はログイン" />
      <TextLink href="/privacy" label="個人情報の扱い" />
    </PublicPage>
  );
}
