import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { getAdminStatus, login, logout, setNewPassword, type AdminStatus } from '../../auth';
import { formatDate } from '../../format';
import { deleteNotice, listNotices, saveNotice, type Notice } from '../../notices';

function Button({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable role="button" accessibilityLabel={label} onPress={onPress} style={[styles.button, danger && styles.danger]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function Field(props: { label: string; value: string; onChangeText: (v: string) => void; secure?: boolean; multiline?: boolean }) {
  return (
    <View style={styles.field}>
      <Text>{props.label}</Text>
      <TextInput
        accessibilityLabel={props.label}
        value={props.value}
        onChangeText={props.onChangeText}
        secureTextEntry={props.secure}
        multiline={props.multiline}
        autoCapitalize="none"
        style={[styles.input, props.multiline && styles.multiline]}
      />
    </View>
  );
}

function LoginForm({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPw] = useState('');
  const [needNew, setNeedNew] = useState(false);
  const [message, setMessage] = useState('');

  const submit = async () => {
    try {
      setMessage('');
      if (needNew) {
        await setNewPassword(newPassword);
        onDone();
      } else if ((await login(email, password)) === 'newPassword') {
        setNeedNew(true);
      } else {
        onDone();
      }
    } catch {
      setMessage('ログインできませんでした。メールアドレスとパスワードを確かめてください');
    }
  };

  return (
    <View style={styles.section}>
      {needNew ? (
        <>
          <Text>初めてのログインです。これから使うパスワードを決めてください（8文字以上、大文字・小文字・数字・記号を含める）。</Text>
          <Field label="新しいパスワード" value={newPassword} onChangeText={setNewPw} secure />
          <Button label="パスワードを決める" onPress={submit} />
        </>
      ) : (
        <>
          <Field label="メールアドレス" value={email} onChangeText={setEmail} />
          <Field label="パスワード" value={password} onChangeText={setPassword} secure />
          <Button label="ログイン" onPress={submit} />
        </>
      )}
      {message ? <Text style={styles.error}>{message}</Text> : null}
    </View>
  );
}

const emptyForm = { id: undefined as string | undefined, title: '', body: '' };

function Editor() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const reload = useCallback(() => {
    listNotices()
      .then(setNotices)
      .catch(() => setMessage('一覧を読み込めませんでした。時間をおいて開き直してください'));
  }, []);
  useEffect(reload, [reload]);

  const save = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      setMessage('題名と本文を入れてください');
      return;
    }
    try {
      const existing = notices.find((n) => n.id === form.id);
      await saveNotice({
        id: form.id,
        title: form.title,
        body: form.body,
        publishedAt: existing?.publishedAt ?? new Date().toISOString(),
      });
      setForm(emptyForm);
      setMessage('保存しました');
      reload();
    } catch {
      setMessage('保存できませんでした。もう一度押してください');
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteNotice(id);
      setConfirmId(null);
      setMessage('消しました');
      reload();
    } catch {
      setMessage('消せませんでした。もう一度押してください');
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{form.id ? 'お知らせを直す' : 'お知らせを書く'}</Text>
      <Field label="題名" value={form.title} onChangeText={(title) => setForm({ ...form, title })} />
      <Field label="本文" value={form.body} onChangeText={(body) => setForm({ ...form, body })} multiline />
      <View style={styles.row}>
        <Button label="保存する" onPress={save} />
        {form.id ? <Button label="書くのをやめる" onPress={() => setForm(emptyForm)} /> : null}
      </View>
      {message ? <Text style={styles.message}>{message}</Text> : null}

      <Text style={styles.heading}>これまでのお知らせ</Text>
      {notices.map((n) => (
        <View key={n.id} style={styles.item}>
          <Text style={styles.date}>{formatDate(n.publishedAt)}</Text>
          <Text style={styles.title}>{n.title}</Text>
          {confirmId === n.id ? (
            <View style={styles.row}>
              <Text>本当に消しますか？</Text>
              <Button label="消す" danger onPress={() => remove(n.id)} />
              <Button label="やめる" onPress={() => setConfirmId(null)} />
            </View>
          ) : (
            <View style={styles.row}>
              <Button label={`${n.title} を直す`} onPress={() => setForm({ id: n.id, title: n.title, body: n.body })} />
              <Button label={`${n.title} を消す`} danger onPress={() => setConfirmId(n.id)} />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

export default function Admin() {
  const [status, setStatus] = useState<AdminStatus | 'checking'>('checking');
  const refresh = useCallback(() => {
    getAdminStatus()
      .then(setStatus)
      .catch(() => setStatus('signedOut'));
  }, []);
  useEffect(refresh, [refresh]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {status === 'checking' ? <Text>確認しています…</Text> : null}
      {status === 'signedOut' ? <LoginForm onDone={refresh} /> : null}
      {status === 'notAdmin' ? <Text style={styles.error}>このアカウントには管理の権限がありません</Text> : null}
      {status === 'admin' ? <Editor /> : null}
      {status === 'admin' || status === 'notAdmin' ? (
        <Button label="ログアウト" onPress={() => logout().then(refresh)} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  section: { gap: 12 },
  heading: { fontSize: 18, fontWeight: 'bold', marginTop: 8 },
  field: { gap: 4 },
  input: { borderWidth: 1, borderColor: '#bbb', borderRadius: 6, padding: 10, fontSize: 16 },
  multiline: { minHeight: 140, textAlignVertical: 'top' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  button: { backgroundColor: '#1F3A93', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 6 },
  danger: { backgroundColor: '#B03A2E' },
  buttonText: { color: '#fff', fontSize: 15 },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderColor: '#ddd', gap: 6 },
  date: { color: '#666', fontSize: 13 },
  title: { fontSize: 16, fontWeight: 'bold' },
  message: { color: '#1F3A93' },
  error: { color: '#B03A2E' },
});
