import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ConfirmRow } from '../components/ConfirmRow';
import { Button, ui } from '../components/ui';
import { listAllMembers, reviewMember, type MyMember } from '../members';

type Decision = 'approve' | 'reject';
const WORDS: Record<Decision, string> = { approve: '承認', reject: '却下' };

// 登録の承認・却下と、登録した人の一覧（会長だけ）
export function ApprovalSection() {
  const [members, setMembers] = useState<MyMember[] | null>(null);
  const [asking, setAsking] = useState<{ id: string; decision: Decision } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const reload = useCallback(() => {
    listAllMembers()
      .then(setMembers)
      .catch(() => setMessage('登録した人を読み込めませんでした。時間をおいて開き直してください'));
  }, []);
  useEffect(reload, [reload]);

  const review = async (id: string, decision: Decision) => {
    setBusy(true);
    try {
      await reviewMember(id, decision);
      setAsking(null);
      setMessage(`${WORDS[decision]}しました`);
      reload();
    } catch {
      setMessage('できませんでした。もう一度押してください');
    } finally {
      setBusy(false);
    }
  };

  const row = (m: MyMember, decisions: Decision[]) => (
    <View key={m.id} style={ui.item}>
      <Text style={ui.itemTitle}>{m.name}</Text>
      <Text>{`${m.gradYear}年卒 ／ ${m.seminar} ／ ${m.email}`}</Text>
      {asking?.id === m.id ? (
        <ConfirmRow
          question={`本当に${WORDS[asking.decision]}しますか？`}
          yes={`${WORDS[asking.decision]}する`}
          danger={asking.decision === 'reject'}
          busy={busy}
          onYes={() => review(m.id, asking.decision)}
          onNo={() => setAsking(null)}
        />
      ) : (
        <View style={ui.row}>
          {decisions.map((d) => (
            <Button
              key={d}
              label={`${m.name} を${WORDS[d]}する`}
              danger={d === 'reject'}
              onPress={() => setAsking({ id: m.id, decision: d })}
            />
          ))}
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
      {members && by('pending').length === 0 ? <Text>承認待ちの人はいません</Text> : null}
      {by('pending').map((m) => row(m, ['approve', 'reject']))}
      {approved.length > 0 ? <Text style={ui.heading}>{`承認した人（${approved.length}人）`}</Text> : null}
      {approved.map((m) => row(m, []))}
      {rejected.length > 0 ? <Text style={ui.heading}>{`却下した人（${rejected.length}人）`}</Text> : null}
      {rejected.map((m) => row(m, ['approve']))}
    </View>
  );
}
