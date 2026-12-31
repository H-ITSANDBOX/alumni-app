import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Page } from '../../components/ui';
import { formatDate } from '../../format';
import { COLORS } from '../../hp/theme';
import { listNotices, type Notice } from '../../notices';

type State = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; notices: Notice[] };

export default function NoticeList() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    listNotices()
      .then((notices) => setState({ kind: 'ready', notices }))
      .catch(() => setState({ kind: 'error' }));
  }, []);

  if (state.kind === 'loading') {
    return (
      <Page>
        <Text style={styles.message}>読み込み中です…</Text>
      </Page>
    );
  }
  if (state.kind === 'error') {
    return (
      <Page>
        <Text style={styles.message}>読み込めませんでした。時間をおいて開き直してください</Text>
      </Page>
    );
  }
  if (state.notices.length === 0) {
    return (
      <Page>
        <Text style={styles.message}>まだお知らせはありません</Text>
      </Page>
    );
  }
  return (
    <ScrollView testID="page" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      {state.notices.map((n) => (
        <Link key={n.id} href={`/notices/${n.id}`}>
          <View style={styles.item}>
            <Text style={styles.date}>{formatDate(n.publishedAt)}</Text>
            <Text style={styles.title}>{n.title}</Text>
          </View>
        </Link>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  message: { fontSize: 16 },
  item: { padding: 12, borderBottomWidth: 1, borderColor: COLORS.rule },
  date: { color: COLORS.note, fontSize: 13 },
  title: { fontSize: 17, fontWeight: 'bold', flexShrink: 1 },
});
