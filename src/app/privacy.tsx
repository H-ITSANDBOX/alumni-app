import { SiteTextView } from '../components/SiteTextView';
import { Page, TextLink } from '../components/ui';

export default function Privacy() {
  return (
    <Page>
      <SiteTextView textKey="privacy" />
      <TextLink href="/contact" label="問い合わせ" />
    </Page>
  );
}
