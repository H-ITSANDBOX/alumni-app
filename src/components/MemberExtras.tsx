import { useState } from 'react';
import { Text, View } from 'react-native';
import { checkText, NOTE_MAX } from '../../amplify/functions/shared/board-logic';
import { saveMyNote, setBoardMail, type MyMember } from '../members';
import { Button, Checkbox, Field, TextLink, ui } from './ui';

type Props = { member: MyMember; onSaved: (change: Partial<MyMember>) => void };

const RETRY = '保存できませんでした。もう一度押してください';
const TOO_LONG = `近況は${NOTE_MAX}字までにしてください`;

// 承認された会員だけに出す欄：近況、週1回のメール、掲示板への入り口
export function MemberExtras({ member, onSaved }: Props) {
  // null は「まだ直していない」。そのときは保存してある近況を出す
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [mailBusy, setMailBusy] = useState(false);
  const [mailMessage, setMailMessage] = useState('');
  const note = draft ?? member.note;

  const save = async () => {
    // 空は「近況を消す」なので通す
    if (checkText(note, NOTE_MAX) === 'tooLong') {
      setMessage(TOO_LONG);
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await saveMyNote(note);
      onSaved({ note: note.trim(), noteUpdatedAt: new Date().toISOString() });
      setDraft(null);
      setMessage('近況を保存しました');
    } catch (e) {
      setMessage(e instanceof Error && e.message === 'tooLong' ? TOO_LONG : RETRY);
    } finally {
      setBusy(false);
    }
  };

  const changeMail = async (on: boolean) => {
    if (mailBusy) return;
    setMailBusy(true);
    setMailMessage('');
    try {
      await setBoardMail(on);
      onSaved({ boardMail: on });
    } catch {
      setMailMessage(RETRY);
    } finally {
      setMailBusy(false);
    }
  };

  return (
    <View style={ui.section}>
      <TextLink href="/board" label="卒業年の掲示板へ" />
      <Field
        label="近況のひとこと"
        hint={`${NOTE_MAX}字まで。同じ卒業年の会員が読めます`}
        value={note}
        onChangeText={setDraft}
        multiline
      />
      {member.isPublic ? null : (
        <Text style={ui.hint}>いまは公開しない設定なので、近況はほかの会員に出ません</Text>
      )}
      <Button label="近況を保存" onPress={save} disabled={busy} />
      {message ? <Text style={ui.message}>{message}</Text> : null}
      <Checkbox
        label="掲示板の新しい書き込みをメールで受け取る"
        checked={member.boardMail}
        onChange={changeMail}
      />
      {mailMessage ? <Text style={ui.error}>{mailMessage}</Text> : null}
    </View>
  );
}
