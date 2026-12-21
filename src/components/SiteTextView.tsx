import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { getSiteText } from '../siteText';
import type { SiteTextKey } from '../siteTextDefaults';
import { ui } from './ui';

// HP の文章を出す。改行はそのまま出る
export function SiteTextView({ textKey }: { textKey: SiteTextKey }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    getSiteText(textKey).then(setText);
  }, [textKey]);
  return <Text style={ui.body}>{text ?? '読み込み中…'}</Text>;
}
