import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ConfirmRow } from '../components/ConfirmRow';
import { Button, NoteText, ui } from '../components/ui';
import { clearMemberNote, listAllMembers, reviewMember, type MyMember } from '../members';

type Action = 'approve' | 'reject' | 'cancel';
const WORDS: Record<Action, { button: (name: string) => string; verb: string; done: string }> = {
  approve: { button: (name) => `${name} を承認する`, verb: '承認', done: '承認しました' },
  reject: { button: (name) => `${name} を却下する`, verb: '却下', done: '却下しました' },
  // 間違えて承認したとき。取り消した人は「却下した人」に移り、会員の一覧を見られなくなる
  cancel: { button: (name) => `${name} の承認を取り消す`, verb: '承認を取り消', done: '承認を取り消しました' },
};
const yes = (action: Action) => (action === 'cancel' ? '承認を取り消す' : `${WORDS[action].verb}する`);

// 却下と承認の取り消しは、掲示板の書き込みと近況も片付ける（承認し直しても戻らない）
const ERASE_NOTE = '掲示板の書き込みと近況は消え、戻りません。';

// 登録の承認・却下と、登録した人の一覧（会長だけ）
export function ApprovalSection() {
  const [members, setMembers] = useState<MyMember[] | null>(null);
  const [asking, setAsking] = useState<{ id: string; action: Action } | null>(null);
  // 近況を消す確認を出している人
  const [clearing, setClearing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const reload = useCallback(() => {
    listAllMembers()
      .then(setMembers)
      .catch(() => setMessage('登録した人を読み込めませんでした。時間をおいて開き直してください'));
  }, []);
  useEffect(reload, [reload]);

  const review = async (id: string, action: Action) => {
    setBusy(true);
    try {
      await reviewMember(id, action === 'approve' ? 'approve' : 'reject');
      setAsking(null);
      setMessage(WORDS[action].done);
      reload();
    } catch {
      setMessage('できませんでした。もう一度押してください');
    } finally {
      setBusy(false);
    }
  };

  const clearNote = async (id: string) => {
    setBusy(true);
    try {
      await clearMemberNote(id);
      setClearing(null);
      setMessage('近況を消しました');
      reload();
    } catch {
      setMessage('できませんでした。もう一度押してください');
    } finally {
      setBusy(false);
    }
  };

  const row = (m: MyMember, actions: Action[]) => (
    <View key={m.id} style={ui.item}>
      <Text style={ui.itemTitle}>{m.name}</Text>
      <Text style={ui.body}>{`${m.gradYear}年卒 ／ ${m.seminar} ／ ${m.email}`}</Text>
      {m.status === 'approved' && m.note ? (
        <View>
          <Text style={ui.hint}>近況</Text>
          <NoteText note={m.note} updatedAt={m.noteUpdatedAt} />
        </View>
      ) : null}
      {asking?.id === m.id ? (
        <ConfirmRow
          question={`本当に${WORDS[asking.action].verb}しますか？${asking.action === 'approve' ? '' : ERASE_NOTE}`}
          yes={yes(asking.action)}
          danger={asking.action !== 'approve'}
          busy={busy}
          onYes={() => review(m.id, asking.action)}
          onNo={() => setAsking(null)}
        />
      ) : clearing === m.id ? (
        <ConfirmRow
          question="この人の近況を消します。元に戻せません。"
          yes="消す"
          danger
          busy={busy}
          onYes={() => clearNote(m.id)}
          onNo={() => setClearing(null)}
        />
      ) : (
        <View style={ui.row}>
          {actions.map((a) => (
            <Button
              key={a}
              label={WORDS[a].button(m.name)}
              danger={a !== 'approve'}
              onPress={() => setAsking({ id: m.id, action: a })}
            />
          ))}
          {m.status === 'approved' && m.note ? (
            <Button label="近況を消す" danger onPress={() => setClearing(m.id)} />
          ) : null}
        </View>
      )}
    </View>
  );

  const by = (status: MyMember['status']) => (members ?? []).filter((m) => m.status === status);
  const approved = by('approved');
  const rejected = by('rejected');
  return (
    <View style={ui.section}>
      <Text style={ui.heading}>登録の承認</Text>
      {message ? <Text style={ui.message}>{message}</Text> : null}
      {members && by('pending').length === 0 ? <Text style={ui.body}>承認待ちの人はいません</Text> : null}
      {by('pending').map((m) => row(m, ['approve', 'reject']))}
      {approved.length > 0 ? <Text style={ui.heading}>{`承認した人（${approved.length}人）`}</Text> : null}
      {approved.map((m) => row(m, ['cancel']))}
      {rejected.length > 0 ? <Text style={ui.heading}>{`却下した人（${rejected.length}人）`}</Text> : null}
      {rejected.map((m) => row(m, ['approve']))}
    </View>
  );
}
