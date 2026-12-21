import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SiteTextView } from '../components/SiteTextView';
import { LinkButton, Page, TextLink, ui } from '../components/ui';
import { formatDate } from '../format';
import { listNotices, type Notice } from '../notices';
import { SITE } from '../site';

function LatestNotices() {
  const [notices, setNotices] = useState<Notice[] | 'loading' | 'error'>('loading');
  useEffect(() => {
    listNotices()
      .then((all) => setNotices(all.slice(0, 3)))
      .catch(() => setNotices('error'));
  }, []);

  if (notices === 'loading') return <Text>読み込み中…</Text>;
  if (notices === 'error') return <Text>いまはお知らせを読み込めません</Text>;
  if (notices.length === 0) return <Text>まだお知らせはありません</Text>;
  return notices.map((n) => (
    <Link key={n.id} href={`/notices/${n.id}`}>
      <View style={styles.notice}>
        <Text style={ui.date}>{formatDate(n.publishedAt)}</Text>
        <Text style={ui.link}>{n.title}</Text>
      </View>
    </Link>
  ));
}

export default function Home() {
  return (
    <Page>
      <Text style={ui.title}>{SITE.name}</Text>
      <SiteTextView textKey="intro" />
      <LinkButton href="/register" label="登録する" />

      <Text style={ui.heading}>新しいお知らせ</Text>
      <LatestNotices />

      <View style={ui.section}>
        <LinkButton href="/about" label="同窓会について" />
        <LinkButton href="/subsidy" label="集まりへの補助" />
        <LinkButton href="/notices" label="お知らせ" />
        <LinkButton href="/login" label="ログイン" />
      </View>

      <View style={styles.footer}>
        <TextLink href="/contact" label="問い合わせ" />
        <TextLink href="/privacy" label="個人情報の扱い" />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  notice: { gap: 2 },
  footer: { flexDirection: 'row', gap: 20, marginTop: 12 },
});
