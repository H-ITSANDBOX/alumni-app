import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { getSession } from '../auth';
import { Field, Page, TextLink, ui } from '../components/ui';
import { formatDate } from '../format';
import { listPublicMembers, type PublicMember } from '../members';

type State =
  | { kind: 'loading' | 'error' | 'signedOut' | 'waiting' }
  | { kind: 'ready'; members: PublicMember[] };

// 近況と更新日
function noteLine(note: string, updatedAt?: string | null): string {
  return updatedAt ? `「${note}」 ${formatDate(updatedAt)}` : `「${note}」`;
}

function MemberList({ members }: { members: PublicMember[] }) {
  const [yearText, setYearText] = useState('');
  const year = yearText.normalize('NFKC').trim();
  const shown = year ? members.filter((m) => String(m.gradYear) === year) : members;
  // 一覧は裏側で卒業年の新しい順に並んでいる
  const years = [...new Set(shown.map((m) => m.gradYear))];

  if (members.length === 0) return <Text style={ui.body}>まだ公開している会員はいません</Text>;
  return (
    <>
      <Field
        label="卒業年で絞り込む"
        hint="例：2008（空にすると全員が出ます）"
        value={yearText}
        onChangeText={setYearText}
        keyboardType="number-pad"
      />
      {shown.length === 0 ? <Text style={ui.body}>この年の会員は、まだいません</Text> : null}
      {years.map((y) => (
        <View key={y} style={ui.item}>
          <Text style={ui.itemTitle}>{y}年卒</Text>
          {shown
            .filter((m) => m.gradYear === y)
            .map((m, i) => (
              <View key={i}>
                <Text style={ui.body}>{`${m.name}（${m.seminar}）`}</Text>
                {m.note ? <Text style={ui.hint}>{noteLine(m.note, m.noteUpdatedAt)}</Text> : null}
              </View>
            ))}
        </View>
      ))}
    </>
  );
}

export default function Members() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    // 見られるかどうかは裏側が決める。ここでは、見られない人に理由を出すために確かめる
    async function load(): Promise<State> {
      const { signedIn, groups } = await getSession(true);
      if (!signedIn) return { kind: 'signedOut' };
      if (!groups.includes('members') && !groups.includes('admins')) return { kind: 'waiting' };
      return { kind: 'ready', members: await listPublicMembers() };
    }
    load()
      .then(setState)
      .catch(() => setState({ kind: 'error' }));
  }, []);

  return (
    <Page>
      {state.kind === 'loading' ? <Text>読み込み中…</Text> : null}
      {state.kind === 'error' ? <Text>読み込めませんでした。時間をおいて開き直してください</Text> : null}
      {state.kind === 'signedOut' ? (
        <>
          <Text style={ui.body}>会員の一覧は、承認された卒業生だけが見られます</Text>
          <TextLink href="/login" label="ログイン" />
        </>
      ) : null}
      {state.kind === 'waiting' ? (
        <>
          <Text style={ui.body}>会長の承認をお待ちください</Text>
          <TextLink href="/me" label="自分の情報を見る" />
        </>
      ) : null}
      {state.kind === 'ready' ? (
        <>
          <TextLink href="/board" label="卒業年の掲示板へ" />
          <MemberList members={state.members} />
        </>
      ) : null}
    </Page>
  );
}
