import { Text, View } from 'react-native';
import { PublicPage, PublicSection } from '../components/PublicPage';
import { ui } from '../components/ui';

// HP をスマホのホーム画面に置く方法（アプリのように、アイコンから開ける）
export default function Install() {
  return (
    <PublicPage page="install">
      <PublicSection title="置くとできること">
        <Text style={ui.body}>
          この HP は、スマホのホーム画面にアイコンとして置けます。次からはアイコンを押すだけで開けます。お金はかかりません。
        </Text>
      </PublicSection>

      <PublicSection title="iPhone の場合（Safari で開く）">
        <View style={ui.section}>
          <Text style={ui.body}>1. この HP を Safari で開きます</Text>
          <Text style={ui.body}>2. 画面の下（または上）にある共有のボタン（四角から上向きの矢印が出ている形）を押します</Text>
          <Text style={ui.body}>3. 出てきた一覧を下へ動かし、「ホーム画面に追加」を押します</Text>
          <Text style={ui.body}>4. 右上の「追加」を押すと、ホーム画面にアイコンが出ます</Text>
        </View>
      </PublicSection>

      <PublicSection title="Android の場合（Chrome で開く）">
        <View style={ui.section}>
          <Text style={ui.body}>1. この HP を Chrome で開きます</Text>
          <Text style={ui.body}>2. 右上の「︙」（点が縦に3つ）を押します</Text>
          <Text style={ui.body}>3. 「ホーム画面に追加」を押します（「アプリをインストール」と出る機種もあります）</Text>
          <Text style={ui.body}>4. 「追加」を押すと、ホーム画面にアイコンが出ます</Text>
        </View>
      </PublicSection>

      <PublicSection title="LINE や Facebook の中で開いたとき">
        <Text style={ui.body}>右上のメニューから「ブラウザで開く」を選んでから進めてください。</Text>
      </PublicSection>
    </PublicPage>
  );
}
