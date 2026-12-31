import { SiteTextView } from '../components/SiteTextView';
import { PublicPage } from '../components/PublicPage';
import { TextLink } from '../components/ui';

export default function Subsidy() {
  return (
    <PublicPage page="subsidy">
      <SiteTextView textKey="subsidy" />
      <TextLink href="/contact" label="問い合わせ" />
    </PublicPage>
  );
}
