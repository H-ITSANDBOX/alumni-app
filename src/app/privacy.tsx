import { SiteTextView } from '../components/SiteTextView';
import { PublicPage } from '../components/PublicPage';
import { TextLink } from '../components/ui';

export default function Privacy() {
  return (
    <PublicPage page="privacy">
      <SiteTextView textKey="privacy" />
      <TextLink href="/contact" label="問い合わせ" />
    </PublicPage>
  );
}
