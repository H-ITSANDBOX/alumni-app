import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ConfirmRow } from '../components/ConfirmRow';
import { Button, ui } from '../components/ui';
import { formatDate } from '../format';
import { deleteInquiry, listInquiries, type Inquiry } from '../inquiries';

// 届いた問い合わせ（会長だけ）。返事は、書かれたメールアドレスに普通のメールで送る
export function InquirySection() {
  const [inquiries, setInquiries] = useState<Inquiry[] | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const reload = useCallback(() => {
    listInquiries()
      .then(setInquiries)
      .catch(() => setMessage('問い合わせを読み込めませんでした。時間をおいて開き直してください'));
  }, []);
  useEffect(reload, [reload]);

  const remove = async (id: string) => {
    try {
      await deleteInquiry(id);
      setConfirmId(null);
      setMessage('消しました');
      reload();
    } catch {
      setMessage('消せませんでした。もう一度押してください');
    }
  };

  return (
    <View style={ui.section}>
      <Text style={ui.heading}>問い合わせ</Text>
      {message ? <Text style={ui.message}>{message}</Text> : null}
      {inquiries?.length === 0 ? <Text style={ui.body}>問い合わせはありません</Text> : null}
      {inquiries?.map((q) => (
        <View key={q.id} style={ui.item}>
          <Text style={ui.date}>{formatDate(q.createdAt)}</Text>
          <Text style={ui.itemTitle}>{`${q.name} ／ ${q.email}`}</Text>
          <Text style={ui.body}>{q.body}</Text>
          {confirmId === q.id ? (
            <ConfirmRow
              question="本当に消しますか？"
              yes="消す"
              danger
              onYes={() => remove(q.id)}
              onNo={() => setConfirmId(null)}
            />
          ) : (
            <View style={ui.row}>
              <Button label={`${q.name} の問い合わせを消す`} danger onPress={() => setConfirmId(q.id)} />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
