import { currentReadAuthMode, getClient, throwIfErrors } from './api';
import { SITE_TEXT_DEFAULTS, type SiteTextKey } from './siteTextDefaults';

// HP の文章を読む。まだ直していないとき・読めないときは初期の文章を返し、ページを空にしない
export async function getSiteText(key: SiteTextKey): Promise<string> {
  try {
    const res = await getClient().models.SiteText.get({ key }, { authMode: await currentReadAuthMode() });
    throwIfErrors(res.errors);
    return res.data?.body ?? SITE_TEXT_DEFAULTS[key];
  } catch {
    return SITE_TEXT_DEFAULTS[key];
  }
}

// 直せるのは admins だけ。直すときは初期の文章に戻さず、読めなければ失敗にする
// （初期の文章を土台に保存して、直した文章を失うのを防ぐ）
export async function loadSiteTextForEdit(key: SiteTextKey): Promise<string> {
  const res = await getClient().models.SiteText.get({ key }, { authMode: 'userPool' });
  throwIfErrors(res.errors);
  return res.data?.body ?? SITE_TEXT_DEFAULTS[key];
}

export async function saveSiteText(key: SiteTextKey, body: string): Promise<void> {
  const { SiteText } = getClient().models;
  const existing = await SiteText.get({ key }, { authMode: 'userPool' });
  throwIfErrors(existing.errors);
  const res = existing.data
    ? await SiteText.update({ key, body }, { authMode: 'userPool' })
    : await SiteText.create({ key, body }, { authMode: 'userPool' });
  throwIfErrors(res.errors);
}
