import { Text } from 'react-native';
import { TextLink, ui } from './ui';

// 掲示板を使えない人に、理由と次にすることを出す
export function BoardClosed({ kind }: { kind: 'signedOut' | 'waiting' }) {
  return kind === 'signedOut' ? (
    <>
      <Text style={ui.body}>掲示板は、承認された卒業生だけが見られます</Text>
      <TextLink href="/login" label="ログイン" />
    </>
  ) : (
    <>
      <Text style={ui.body}>同窓会の承認をお待ちください</Text>
      <TextLink href="/me" label="自分の情報を見る" />
    </>
  );
}
