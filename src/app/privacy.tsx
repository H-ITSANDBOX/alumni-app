import { SiteTextView } from '../components/SiteTextView';
import { PublicPage } from '../components/PublicPage';

export default function Privacy() {
  return (
    <PublicPage page="privacy">
      <SiteTextView textKey="privacy" title="個人情報の扱い" />
    </PublicPage>
  );
}
