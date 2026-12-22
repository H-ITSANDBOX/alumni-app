import { getSiteText } from '../src/siteText';
import { SITE_TEXT_DEFAULTS } from '../src/siteTextDefaults';

const mockGet = jest.fn();
jest.mock('aws-amplify/data', () => ({
  generateClient: () => ({ models: { SiteText: { get: mockGet } } }),
}));
jest.mock('aws-amplify/auth', () => ({ fetchAuthSession: jest.fn().mockResolvedValue({}) }));

beforeEach(() => mockGet.mockReset());

it('会長が直した文章があれば、それを返す', async () => {
  mockGet.mockResolvedValue({ data: { key: 'subsidy', body: '直した文章' } });
  expect(await getSiteText('subsidy')).toBe('直した文章');
});

it('まだ直していなければ、初期の文章を返す', async () => {
  mockGet.mockResolvedValue({ data: null });
  expect(await getSiteText('subsidy')).toBe(SITE_TEXT_DEFAULTS.subsidy);
});

it('読み込みに失敗しても、初期の文章を返す', async () => {
  mockGet.mockRejectedValue(new Error('通信できない'));
  expect(await getSiteText('subsidy')).toBe(SITE_TEXT_DEFAULTS.subsidy);
  mockGet.mockResolvedValue({ data: null, errors: [{ message: 'x' }] });
  expect(await getSiteText('subsidy')).toBe(SITE_TEXT_DEFAULTS.subsidy);
});

it('初期の文章に、決まったことが書いてある', () => {
  expect(SITE_TEXT_DEFAULTS.subsidy).toContain('1人 1,000円');
  expect(SITE_TEXT_DEFAULTS.subsidy).toContain('申請は準備中です');
  expect(SITE_TEXT_DEFAULTS.privacy).toContain('登録を消す');
  expect(Object.values(SITE_TEXT_DEFAULTS).join('')).not.toMatch(/入会|会費/);
});
