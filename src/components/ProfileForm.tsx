import { useState } from 'react';
import { Text, View } from 'react-native';
import { saveMyMember, type MyMember } from '../members';
import { validateProfile, type ProfileInput } from '../validation';
import { Button, Checkbox, Field, ui } from './ui';

type Props = { member: MyMember | null; onSaved: (saved: MyMember) => void };

// 自分の情報の欄。初めての登録（member が null）と、あとから直すときの両方で使う
export function ProfileForm({ member, onSaved }: Props) {
  const [form, setForm] = useState<ProfileInput>({
    name: member?.name ?? '',
    gradYear: member ? String(member.gradYear) : '',
    seminar: member?.seminar ?? '',
    isPublic: member?.isPublic ?? false,
    shareContacts: member?.shareContacts ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const save = async () => {
    const problem = validateProfile(form, new Date().getFullYear());
    setMessage(problem ?? '');
    if (problem) return;
    setBusy(true);
    try {
      const saved = await saveMyMember(form);
      setMessage('保存しました');
      // 近況とメールの設定は、前の値を残す（初めての登録は、近況なし・メールは受け取る）
      onSaved({ note: '', noteUpdatedAt: null, boardMail: true, ...member, ...saved });
    } catch {
      setMessage('保存できませんでした。もう一度押してください');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={ui.section}>
      {member?.status === 'approved' ? (
        <Text style={ui.hint}>名前・卒業年・ゼミを変えると、もう一度同窓会の承認が必要になります</Text>
      ) : null}
      <Field label="名前" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
      <Field
        label="卒業年（西暦）"
        hint="例：2008"
        value={form.gradYear}
        onChangeText={(gradYear) => setForm({ ...form, gradYear })}
        keyboardType="number-pad"
      />
      <Field
        label="卒業研究室（ゼミ）"
        hint="分からなければ「不明」と入れてください"
        value={form.seminar}
        onChangeText={(seminar) => setForm({ ...form, seminar })}
      />
      <Checkbox
        label="承認された卒業生に、名前・卒業年・ゼミを公開する"
        checked={form.isPublic}
        onChange={(isPublic) => setForm({ ...form, isPublic })}
      />
      <Field
        label="知らせてもよい連絡先（なくてもかまいません）"
        hint="メールや LINE の ID など。会員の一覧には出ません"
        value={form.shareContacts}
        onChangeText={(shareContacts) => setForm({ ...form, shareContacts })}
      />
      <Button label={member ? '保存する' : '登録する'} onPress={save} disabled={busy} />
      {message ? <Text style={ui.message}>{message}</Text> : null}
    </View>
  );
}
