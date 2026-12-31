import { Text } from 'react-native';
import { SiteTextView } from '../components/SiteTextView';
import { PublicPage, PublicSection } from '../components/PublicPage';
import { ExternalLink, ui } from '../components/ui';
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
      <SiteTextView textKey="about" title="同窓会のこと" />
      <PublicSection title="外のページ">
        {LINKS.map(({ url, label }) => (url ? <ExternalLink key={label} url={url} label={label} /> : null))}
      </PublicSection>
      <PublicSection title="アプリづくりに参加する">
        <Text style={ui.body}>{SITE.tagline}</Text>
      </PublicSection>
    </PublicPage>
  );
}
