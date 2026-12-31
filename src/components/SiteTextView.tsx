import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { getSiteText } from '../siteText';
import { splitTextSections } from '../siteTextSections';
import type { SiteTextKey } from '../siteTextDefaults';
import { PublicSection } from './PublicPage';
import { ui } from './ui';

// HP の文章を出す。改行はそのまま出る。「【見出し】」の行ごとに見出しを付けて区切り、
// 見出しの無い初めの部分には title を付ける
export function SiteTextView({ textKey, title }: { textKey: SiteTextKey; title: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    getSiteText(textKey).then(setText);
  }, [textKey]);
  if (text === null) return <Text style={ui.body}>読み込み中…</Text>;
  return (
    <>
      {splitTextSections(text).map((s, i) => (
        <PublicSection key={`${i}-${s.title ?? ''}`} title={s.title ?? title}>
          {s.body ? <Text style={ui.body}>{s.body}</Text> : null}
        </PublicSection>
      ))}
    </>
  );
}
