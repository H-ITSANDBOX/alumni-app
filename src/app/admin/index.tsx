import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ApprovalSection } from '../../admin/ApprovalSection';
import { InquirySection } from '../../admin/InquirySection';
import { ReportSection } from '../../admin/ReportSection';
import { SiteTextSection } from '../../admin/SiteTextSection';
import { getAdminStatus, logout, type AdminStatus } from '../../auth';
import { LoginForm } from '../../components/LoginForm';
import { MemberNav } from '../../components/MemberNav';
import { Button, Field, Page, ui } from '../../components/ui';
import { formatDate } from '../../format';
import { deleteNotice, listNotices, saveNotice, type Notice } from '../../notices';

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
    <View style={ui.section}>
      <Text style={ui.heading}>{form.id ? 'お知らせを直す' : 'お知らせを書く'}</Text>
      <Field label="題名" value={form.title} onChangeText={(title) => setForm({ ...form, title })} />
      <Field label="本文" value={form.body} onChangeText={(body) => setForm({ ...form, body })} multiline />
      <View style={ui.row}>
        <Button label="保存する" onPress={save} />
        {form.id ? <Button label="書くのをやめる" onPress={() => setForm(emptyForm)} /> : null}
      </View>
      {message ? <Text style={ui.message}>{message}</Text> : null}

      <Text style={ui.heading}>これまでのお知らせ</Text>
      {notices.map((n) => (
        <View key={n.id} style={ui.item}>
          <Text style={ui.date}>{formatDate(n.publishedAt)}</Text>
          <Text style={ui.itemTitle}>{n.title}</Text>
          {confirmId === n.id ? (
            <View style={ui.row}>
              <Text style={ui.body}>本当に消しますか？</Text>
              <Button label="消す" danger onPress={() => remove(n.id)} />
              <Button label="やめる" onPress={() => setConfirmId(null)} />
            </View>
          ) : (
            <View style={ui.row}>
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

  // この画面でログインしたあとは、メニューを出すかを確かめ直す（key）
  return (
    <Page footer={<MemberNav key={status} current="admin" />}>
      {status === 'checking' ? <Text style={ui.body}>確認しています…</Text> : null}
      {status === 'signedOut' ? <LoginForm onDone={refresh} /> : null}
      {status === 'notAdmin' ? <Text style={ui.error}>このアカウントには管理の権限がありません</Text> : null}
      {status === 'admin' ? (
        <>
          {/* 通報は、会員が増えても埋もれないように一番上に置く */}
          <ReportSection />
          <ApprovalSection />
          <InquirySection />
          <Editor />
          <SiteTextSection />
        </>
      ) : null}
      {status === 'admin' || status === 'notAdmin' ? (
        <Button label="ログアウト" onPress={() => logout().then(refresh)} />
      ) : null}
    </Page>
  );
}
