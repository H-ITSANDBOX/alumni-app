import { Text, View } from 'react-native';
import { PublicPage, PublicSection } from '../components/PublicPage';
import { ExternalLink, PrimaryLinkButton, ui } from '../components/ui';
import { SITE } from '../site';

// 一緒に作る仲間の募集（学生も歓迎）。申し込みは問い合わせから受け付ける
export default function Join() {
  return (
    <PublicPage page="join">
      <PublicSection title="作り方">
        <Text style={ui.body}>
          この HP とアプリは、同窓会と AI が一緒に作っています。プログラムが書けなくても大丈夫です。AI に日本語で「こんな機能がほしい」と頼みながら作ります。
        </Text>
        <Text style={ui.body}>卒業生だけでなく、在学中の学生も歓迎します。</Text>
      </PublicSection>

      <PublicSection title="関わり方">
        <View style={ui.section}>
          <Text style={ui.body}>・アイデアを出す（こんな機能があったらいい、を伝える）</Text>
          <Text style={ui.body}>・試して感想を言う（できたものを触って、使いにくい所を教える）</Text>
          <Text style={ui.body}>・AI と一緒に作る（自分のパソコンで、AI と機能を作る）</Text>
        </View>
      </PublicSection>

      <PublicSection title="申し込み方">
        <Text style={ui.body}>
          問い合わせのページから、名前と、卒業年か学年をひとこと添えて送ってください。同窓会が確認してから、参加の案内をお送りします。
        </Text>
        <PrimaryLinkButton href="/contact?topic=join" label="仲間になる（学生も歓迎）" />
      </PublicSection>

      <PublicSection title="今のコード">
        <Text style={ui.body}>作っているものは、誰でも見られるように公開しています。</Text>
        <ExternalLink url={SITE.githubUrl} label="コードを見る（GitHub）" />
      </PublicSection>
    </PublicPage>
  );
}
