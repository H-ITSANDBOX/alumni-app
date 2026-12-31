import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Field, ui } from '../components/ui';
import { loadSiteTextForEdit, saveSiteText } from '../siteText';
import { SITE_TEXT_LABELS, type SiteTextKey } from '../siteTextDefaults';

const KEYS = Object.keys(SITE_TEXT_LABELS) as SiteTextKey[];

// HP の文章を直す（会長だけ）
export function SiteTextSection() {
  const [editing, setEditing] = useState<{ key: SiteTextKey; body: string } | null>(null);
  const [message, setMessage] = useState('');

  const choose = async (key: SiteTextKey) => {
    setEditing(null);
    setMessage('');
    try {
      setEditing({ key, body: await loadSiteTextForEdit(key) });
    } catch {
      setMessage('今の文章を読み込めませんでした。もう一度選んでください');
    }
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.body.trim()) {
      setMessage('文章を入れてください');
      return;
    }
    try {
      await saveSiteText(editing.key, editing.body);
      setMessage('保存しました');
    } catch {
      setMessage('保存できませんでした。もう一度押してください');
    }
  };

  return (
    <View style={ui.section}>
      <Text style={ui.heading}>HP の文章</Text>
      <Text style={ui.body}>直したいページを選んでください</Text>
      <View style={ui.row}>
        {KEYS.map((key) => (
          <Button key={key} label={SITE_TEXT_LABELS[key]} onPress={() => choose(key)} />
        ))}
      </View>
      {editing ? (
        <>
          <Field
            label={`${SITE_TEXT_LABELS[editing.key]} の文章`}
            value={editing.body}
            onChangeText={(body) => setEditing({ ...editing, body })}
            multiline
          />
          <Button label="文章を保存する" onPress={save} />
        </>
      ) : null}
      {message ? <Text style={ui.message}>{message}</Text> : null}
    </View>
  );
}
