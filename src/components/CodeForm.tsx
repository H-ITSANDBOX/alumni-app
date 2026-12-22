import { useState } from 'react';
import { Text, View } from 'react-native';
import { authErrorMessage, confirmRegistration, resendCode } from '../auth';
import { Button, Field, ui } from './ui';

// メールに届いた確認コードを入れる欄。確認できたら onConfirmed（ログインなど）を呼ぶ
export function CodeForm({ email, onConfirmed }: { email: string; onConfirmed: () => Promise<void> }) {
  const [code, setCode] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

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

  const submit = () =>
    run(async () => {
      // 確認は1回しかできないので、そのあとのログインだけ失敗したときは、ログインからやり直す
      if (!confirmed) {
        await confirmRegistration(email, code);
        setConfirmed(true);
      }
      await onConfirmed();
    });

  const resend = () =>
    run(async () => {
      await resendCode(email);
      setMessage('確認コードを送りました。メールを見てください');
    });

  return (
    <View style={ui.section}>
      <Text style={ui.body}>
        メールで届いた6桁の確認コードを入れてください。届かないときは、迷惑メールの中も見てください。
      </Text>
      <Field label="確認コード" value={code} onChangeText={setCode} keyboardType="number-pad" />
      <View style={ui.row}>
        <Button label="確認する" onPress={submit} disabled={busy} />
        <Button label="確認コードを送り直す" onPress={resend} disabled={busy} />
      </View>
      {message ? <Text style={ui.message}>{message}</Text> : null}
    </View>
  );
}
