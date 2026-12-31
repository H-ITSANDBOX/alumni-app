import { Text, View } from 'react-native';
import { SiteTextView } from '../components/SiteTextView';
import { PublicPage } from '../components/PublicPage';
import { ExternalLink, TextLink, ui } from '../components/ui';
import { SITE } from '../site';

const LINKS = [
  { url: SITE.facebookUrl, label: 'Facebook' },
  { url: SITE.instagramUrl, label: 'Instagram' },
  { url: SITE.deptUrl, label: '学科のホームページ' },
  { url: SITE.rikeiAlumniUrl, label: '理系同窓会のホームページ' },
];

export default function About() {
  return (
    <PublicPage page="about">
      <SiteTextView textKey="about" />
      <Text style={ui.heading}>外のページ</Text>
      {LINKS.map(({ url, label }) => (url ? <ExternalLink key={label} url={url} label={label} /> : null))}
      <View style={ui.section}>
        <Text style={ui.heading}>アプリづくりに参加する</Text>
        <Text style={ui.body}>{SITE.tagline}</Text>
        <TextLink href="/join" label="一緒に作りませんか" />
      </View>
    </PublicPage>
  );
}
