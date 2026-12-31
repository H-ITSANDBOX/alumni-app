import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PublicPage } from '../../components/PublicPage';
import { ui } from '../../components/ui';
import { monoFont } from '../../components/webStyle';
import { formatDate } from '../../format';
import { COLORS, SIZES } from '../../hp/theme';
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
      <PublicPage page="notices">
        <Text style={ui.body}>読み込み中です…</Text>
      </PublicPage>
    );
  }
  if (state.kind === 'error') {
    return (
      <PublicPage page="notices">
        <Text style={ui.body}>読み込めませんでした。時間をおいて開き直してください</Text>
      </PublicPage>
    );
  }
  if (state.notices.length === 0) {
    return (
      <PublicPage page="notices">
        <Text style={ui.body}>まだお知らせはありません</Text>
      </PublicPage>
    );
  }
  return (
    <PublicPage page="notices">
      <View style={styles.list}>
        {state.notices.map((n) => (
          <Link key={n.id} href={`/notices/${n.id}`}>
            <View style={styles.item}>
              <Text style={styles.date}>{formatDate(n.publishedAt)}</Text>
              <Text style={styles.title}>{n.title}</Text>
            </View>
          </Link>
        ))}
      </View>
    </PublicPage>
  );
}

const styles = StyleSheet.create({
  list: { borderTopWidth: SIZES.border, borderColor: COLORS.navy, backgroundColor: COLORS.white },
  item: { padding: 12, gap: 4, minHeight: SIZES.tap, borderBottomWidth: 1, borderColor: COLORS.navy },
  date: { ...monoFont, color: COLORS.note, fontSize: SIZES.small },
  title: { ...ui.itemTitle, fontSize: 17, flexShrink: 1 },
});
