import { Text, View } from 'react-native';
import { Button, ui } from './ui';

type Props = { question: string; yes: string; danger?: boolean; busy?: boolean; onYes: () => void; onNo: () => void };

// 「本当に〜しますか？」の確認を、画面の中に出す
export function ConfirmRow({ question, yes, danger, busy, onYes, onNo }: Props) {
  return (
    <View style={ui.row}>
      <Text style={ui.body}>{question}</Text>
      <Button label={yes} danger={danger} disabled={busy} onPress={onYes} />
      <Button label="やめる" disabled={busy} onPress={onNo} />
    </View>
  );
}
