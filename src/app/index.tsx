import { Link } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SITE } from '../site';

function ExternalLink({ url, label }: { url: string; label: string }) {
  return (
    <Text role="link" style={styles.link} onPress={() => Linking.openURL(url)}>
      {label}
    </Text>
  );
}

export default function Home() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{SITE.name}</Text>
      <Text style={styles.tagline}>{SITE.tagline}</Text>

      <View style={styles.menu}>
        <Link href="/notices" style={styles.button}>
          お知らせ
        </Link>
        <Link href="/join" style={styles.button}>
          一緒に作りませんか
        </Link>
      </View>

      <View style={styles.sns}>
        <ExternalLink url={SITE.facebookUrl} label="Facebook" />
        {SITE.instagramUrl ? <ExternalLink url={SITE.instagramUrl} label="Instagram" /> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: 'bold' },
  tagline: { fontSize: 16, lineHeight: 24 },
  menu: { gap: 12 },
  button: {
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#1F3A93',
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  sns: { flexDirection: 'row', gap: 16 },
  link: { color: '#1F3A93', textDecorationLine: 'underline', fontSize: 16 },
});
