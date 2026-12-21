import { useState } from 'react';
import { Text } from 'react-native';
import { Button, Field, Page, TextLink, ui } from '../components/ui';
import { sendInquiry } from '../inquiries';
import { validateInquiry } from '../validation';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', body: '' });
  const [state, setState] = useState<'editing' | 'sending' | 'sent'>('editing');
  const [error, setError] = useState('');

  const send = async () => {
    const problem = validateInquiry(form);
    setError(problem ?? '');
    if (problem) return;
    setState('sending');
    try {
      await sendInquiry(form);
      setState('sent');
    } catch {
      setError('送れませんでした。時間をおいてもう一度お試しください');
      setState('editing');
    }
  };

  if (state === 'sent') {
    return (
      <Page>
        <Text style={ui.body}>送りました。会長から返事をします</Text>
        <TextLink href="/" label="トップへ戻る" />
      </Page>
    );
  }
  return (
    <Page>
      <Text style={ui.body}>同窓会への質問や相談を送れます。返事は、入れていただいたメールアドレスに送ります。</Text>
      <Field label="名前" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
      <Field
        label="メールアドレス"
        value={form.email}
        onChangeText={(email) => setForm({ ...form, email })}
        keyboardType="email-address"
      />
      <Field label="問い合わせの内容" value={form.body} onChangeText={(body) => setForm({ ...form, body })} multiline />
      <Button label="送る" onPress={send} disabled={state === 'sending'} />
      {error ? <Text style={ui.error}>{error}</Text> : null}
      <TextLink href="/privacy" label="個人情報の扱い" />
    </Page>
  );
}
