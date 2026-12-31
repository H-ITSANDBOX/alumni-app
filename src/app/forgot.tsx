import { useState } from 'react';
import { Text } from 'react-native';
import { authErrorMessage, confirmPasswordReset, requestPasswordReset } from '../auth';
import { PublicPage } from '../components/PublicPage';
import { Button, Field, TextLink, ui } from '../components/ui';

export default function Forgot() {
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const run = async (action: () => Promise<void>, next: 'code' | 'done') => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setStep(next);
    } catch (e) {
      setMessage(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const send = () => run(() => requestPasswordReset(email), 'code');

  if (step === 'done') {
    return (
      <PublicPage page="forgot">
        <Text style={ui.body}>パスワードを変えました。新しいパスワードでログインしてください</Text>
        <TextLink href="/login" label="ログイン" />
      </PublicPage>
    );
  }
  return (
    <PublicPage page="forgot">
      {step === 'email' ? (
        <>
          <Field label="メールアドレス" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Button label="確認コードを送る" onPress={send} disabled={busy} />
        </>
      ) : (
        <>
          <Text style={ui.body}>
            このメールアドレスで登録されていれば、確認コードが届きます。届かないときは、迷惑メールの中も見てください。
          </Text>
          <Field label="確認コード" value={code} onChangeText={setCode} keyboardType="number-pad" />
          <Field
            label="新しいパスワード"
            hint="8文字以上で、大文字・小文字・数字・記号を入れてください"
            value={password}
            onChangeText={setPassword}
            secure
          />
          <Button
            label="パスワードを変える"
            onPress={() => run(() => confirmPasswordReset(email, code, password), 'done')}
            disabled={busy}
          />
          <Button label="確認コードを送り直す" onPress={send} disabled={busy} />
        </>
      )}
      {message ? <Text style={ui.error}>{message}</Text> : null}
      <TextLink href="/contact" label="うまくいかないときは問い合わせ" />
    </PublicPage>
  );
}
