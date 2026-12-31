import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { PublicPage } from '../components/PublicPage';
import { Button, Field, TextLink, ui } from '../components/ui';
import { sendInquiry } from '../inquiries';
import { validateInquiry } from '../validation';

// 仲間の募集（/join）から来たときは、本文の初めに前置きを入れておく（初期値だけなので2回は入らない。constructor など、PREFIX 自身に無い名前は無視する）
const PREFIX: Record<string, string> = { join: '【仲間になりたい】\n' };

export default function Contact() {
  const { topic } = useLocalSearchParams<{ topic?: string }>();
  const [form, setForm] = useState({ name: '', email: '', body: topic && Object.hasOwn(PREFIX, topic) ? PREFIX[topic] : '' });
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
      <PublicPage page="contact">
        <Text style={ui.body}>送りました。会長から返事をします</Text>
        <TextLink href="/" label="トップへ戻る" />
      </PublicPage>
    );
  }
  return (
    <PublicPage page="contact">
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
    </PublicPage>
  );
}
