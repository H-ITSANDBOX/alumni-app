import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { PublicPage } from '../../components/PublicPage';
import { ui } from '../../components/ui';
import { monoFont } from '../../components/webStyle';
import { formatDate } from '../../format';
import { COLORS, SIZES } from '../../hp/theme';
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
  if (state.kind === 'missing') {
    return (
      <PublicPage page="notices">
        <Text style={ui.body}>お知らせが見つかりません</Text>
      </PublicPage>
    );
  }
  const { notice } = state;
  return (
    <PublicPage page="notices">
      <Text style={styles.date}>{formatDate(notice.publishedAt)}</Text>
      <Text style={ui.title}>{notice.title}</Text>
      <Text style={ui.body}>{notice.body}</Text>
    </PublicPage>
  );
}

const styles = StyleSheet.create({
  date: { ...monoFont, color: COLORS.note, fontSize: SIZES.small },
});
