import { SiteTextView } from '../components/SiteTextView';
import { Page, TextLink } from '../components/ui';

export default function Subsidy() {
  return (
    <Page>
      <SiteTextView textKey="subsidy" />
      <TextLink href="/contact" label="問い合わせ" />
    </Page>
  );
}
