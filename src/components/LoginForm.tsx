import { useState } from 'react';
import { Text, View } from 'react-native';
import { authErrorMessage, login, setNewPassword } from '../auth';
import { CodeForm } from './CodeForm';
import { Button, Field, ui } from './ui';

// ログインの欄。初めてのログイン（新しいパスワード）と、確認コードがまだの人も、ここで続けられる
export function LoginForm({ onDone }: { onDone: () => void | Promise<void> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPw] = useState('');
  const [step, setStep] = useState<'login' | 'newPassword' | 'needCode'>('login');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const enter = async () => {
    const result = await login(email, password);
    if (result === 'done') await onDone();
    else setStep(result);
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (e) {
      setMessage(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (step === 'needCode') {
    return <CodeForm email={email} onConfirmed={enter} />;
  }
  return (
    <View style={ui.section}>
      {step === 'newPassword' ? (
        <>
          <Text style={ui.body}>初めてのログインです。これから使うパスワードを決めてください（8文字以上、大文字・小文字・数字・記号を含める）。</Text>
          <Field label="新しいパスワード" value={newPassword} onChangeText={setNewPw} secure />
          <Button
            label="パスワードを決める"
            disabled={busy}
            onPress={() =>
              run(async () => {
                await setNewPassword(newPassword);
                await onDone();
              })
            }
          />
        </>
      ) : (
        <>
          <Field label="メールアドレス" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Field label="パスワード" value={password} onChangeText={setPassword} secure />
          <Button label="ログイン" onPress={() => run(enter)} disabled={busy} />
        </>
      )}
      {message ? <Text style={ui.error}>{message}</Text> : null}
    </View>
  );
}
