import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { formatDate } from '../../format';
import { getNotice, type Notice } from '../../notices';

type State = { kind: 'loading' } | { kind: 'error' } | { kind: 'missing' } | { kind: 'ready'; notice: Notice };

export default function NoticeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    getNotice(String(id))
      .then((notice) => setState(notice ? { kind: 'ready', notice } : { kind: 'missing' }))
      .catch(() => setState({ kind: 'error' }));
  }, [id]);

  if (state.kind === 'loading') {
    return <Text style={styles.message}>読み込み中です…</Text>;
  }
  if (state.kind === 'error') {
    return <Text style={styles.message}>読み込めませんでした。時間をおいて開き直してください</Text>;
  }
  if (state.kind === 'missing') {
    return <Text style={styles.message}>お知らせが見つかりません</Text>;
  }
  const { notice } = state;
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.date}>{formatDate(notice.publishedAt)}</Text>
      <Text style={styles.title}>{notice.title}</Text>
      <Text style={styles.body}>{notice.body}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  message: { padding: 24, fontSize: 16 },
  date: { color: '#666', fontSize: 13 },
  title: { fontSize: 20, fontWeight: 'bold' },
  body: { fontSize: 16, lineHeight: 26 },
});
