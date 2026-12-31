import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { listReports, resolveReport, type BoardReport } from '../board';
import { ConfirmRow } from '../components/ConfirmRow';
import { Button, ui } from '../components/ui';
import { formatDate } from '../format';

// 掲示板の通報を見て、書き込みを消すか、そのままにするかを決める（会長だけ）
export function ReportSection() {
  const [reports, setReports] = useState<BoardReport[] | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const reload = useCallback(() => {
    listReports()
      .then(setReports)
      .catch(() => setMessage('通報を読み込めませんでした。時間をおいて開き直してください'));
  }, []);
  useEffect(reload, [reload]);

  const resolve = async (id: string, removePost: boolean) => {
    setBusy(true);
    try {
      await resolveReport(id, removePost);
      setConfirmId(null);
      setMessage(removePost ? '書き込みを消しました' : 'そのままにしました');
      reload();
    } catch {
      setMessage('できませんでした。もう一度押してください');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={ui.section}>
      <Text style={ui.heading}>通報</Text>
      {message ? <Text style={ui.message}>{message}</Text> : null}
      {reports?.length === 0 ? <Text style={ui.body}>通報はありません</Text> : null}
      {reports?.map((r) => (
        <View key={r.id} style={ui.item}>
          <Text style={ui.itemTitle}>{`${r.postGradYear}年卒の掲示板`}</Text>
          <Text style={ui.date}>{formatDate(r.createdAt)}</Text>
          <Text style={ui.body}>{r.postBody}</Text>
          {confirmId === r.id ? (
            <ConfirmRow
              question="本当に消しますか？消した書き込みは戻りません。"
              yes="消す"
              danger
              busy={busy}
              onYes={() => resolve(r.id, true)}
              onNo={() => setConfirmId(null)}
            />
          ) : (
            <View style={ui.row}>
              <Button label="書き込みを消す" danger disabled={busy} onPress={() => setConfirmId(r.id)} />
              <Button label="そのままにする" disabled={busy} onPress={() => resolve(r.id, false)} />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
