import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { getSession, logout } from '../auth';
import { MemberExtras } from '../components/MemberExtras';
import { MemberNav } from '../components/MemberNav';
import { ProfileForm } from '../components/ProfileForm';
import { Button, Page, TextLink, ui } from '../components/ui';
import { deleteMyRegistration, getMyMember, type MemberStatus, type MyMember } from '../members';

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'signedOut' }
  | { kind: 'ready'; email: string; isAdmin: boolean; member: MyMember | null };

function StatusMessage({ status }: { status: MemberStatus }) {
  if (status === 'approved') {
    return (
      <View style={ui.section}>
        <Text style={ui.body}>承認されています</Text>
        <TextLink href="/members" label="会員の一覧を見る" />
      </View>
    );
  }
  if (status === 'rejected') {
    return (
      <View style={ui.section}>
        <Text style={ui.body}>承認されませんでした。お心当たりがない場合は、問い合わせからご連絡ください</Text>
        <TextLink href="/contact" label="問い合わせ" />
      </View>
    );
  }
  return <Text style={ui.body}>同窓会の承認をお待ちください</Text>;
}

function DeleteRegistration() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const remove = async () => {
    setBusy(true);
    try {
      if ((await deleteMyRegistration()) === 'admin') {
        setMessage('管理用のアカウントは消せません');
        setConfirming(false);
        return;
      }
    } catch {
      setMessage('消せませんでした。もう一度押してください');
      return;
    } finally {
      setBusy(false);
    }
    // ログインのもとはもう消えているので、ログアウトの失敗は気にせずトップへ戻る
    await logout().catch(() => undefined);
    router.replace('/');
  };

  return (
    <View style={ui.section}>
      <Text style={ui.heading}>登録を消す</Text>
      {confirming ? (
        <View style={ui.row}>
          <Text style={ui.body}>本当に消しますか？登録した情報はすべて消えます</Text>
          <Button label="消す" danger onPress={remove} disabled={busy} />
          <Button label="やめる" onPress={() => setConfirming(false)} disabled={busy} />
        </View>
      ) : (
        <Button label="登録を消す" danger onPress={() => setConfirming(true)} />
      )}
      {message ? <Text style={ui.error}>{message}</Text> : null}
    </View>
  );
}

export default function Me() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  const load = useCallback(async () => {
    try {
      // 承認された直後でも正しく出るように、ログイン情報を取り直してから読む
      const { signedIn, email, groups } = await getSession(true);
      if (!signedIn) {
        setState({ kind: 'signedOut' });
        return;
      }
      setState({ kind: 'ready', email: email ?? '', isAdmin: groups.includes('admins'), member: await getMyMember() });
    } catch {
      setState({ kind: 'error' });
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (state.kind !== 'ready') {
    return (
      <Page footer={<MemberNav current="me" />}>
        {state.kind === 'loading' ? <Text style={ui.body}>読み込み中…</Text> : null}
        {state.kind === 'error' ? <Text style={ui.body}>読み込めませんでした。時間をおいて開き直してください</Text> : null}
        {state.kind === 'signedOut' ? (
          <>
            <Text style={ui.body}>自分の情報を見るには、ログインしてください</Text>
            <TextLink href="/login" label="ログイン" />
          </>
        ) : null}
      </Page>
    );
  }

  const { member, email, isAdmin } = state;
  // 登録を直して承認待ちに変わったら、メニューを出すかを確かめ直す（key）
  return (
    <Page footer={<MemberNav key={member?.status} current="me" />}>
      {member ? <StatusMessage status={member.status} /> : null}
      {isAdmin ? <TextLink href="/admin" label="管理画面" /> : null}
      {member?.status === 'approved' ? (
        <MemberExtras
          member={member}
          onSaved={(change) =>
            // 近況とメールの保存が重なっても片方が戻らないように、いまの値に足す
            setState((now) =>
              now.kind === 'ready' && now.member ? { ...now, member: { ...now.member, ...change } } : now,
            )
          }
        />
      ) : null}
      <Text style={ui.heading}>{member ? '登録した内容' : '同窓会に知らせる内容'}</Text>
      <Text style={ui.body}>メールアドレス：{email}</Text>
      <ProfileForm member={member} onSaved={(saved) => setState({ ...state, member: saved })} />
      <Button label="ログアウト" onPress={() => logout().finally(() => router.replace('/'))} />
      <DeleteRegistration />
    </Page>
  );
}
