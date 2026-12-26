import { Linking, ScrollView, StyleSheet, Text } from 'react-native';
import { SITE } from '../site';

export default function Join() {
  return (
    <ScrollView testID="page" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Text style={styles.title}>同窓会アプリを、一緒に作りませんか</Text>
      <Text style={styles.body}>
        このアプリは、同窓生が自分たちで作っています。プログラムが書けなくても大丈夫です。AI（Claude
        Code）に日本語で「こんな機能がほしい」と頼みながら、一緒に作ります。
      </Text>
      <Text style={styles.body}>
        関わり方は3つあります。アイデアを出す／試して感想を言う／AI と一緒に機能を作る。
      </Text>
      <Text style={styles.subtitle}>申し込み方</Text>
      <Text style={styles.body}>
        同窓会の Facebook ページに、メッセージで氏名・卒業年を送ってください。会長が同窓生であることを確認してから、参加の案内をお送りします。
      </Text>
      <Text role="link" style={styles.link} onPress={() => Linking.openURL(SITE.facebookUrl)}>
        Facebook ページを開く
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 14, maxWidth: 720, width: '100%', alignSelf: 'center' },
  title: { fontSize: 20, fontWeight: 'bold' },
  subtitle: { fontSize: 17, fontWeight: 'bold', marginTop: 8 },
  body: { fontSize: 16, lineHeight: 26 },
  link: { color: '#1F3A93', textDecorationLine: 'underline', fontSize: 16 },
});
