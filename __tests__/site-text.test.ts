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

it('個人情報の扱いに、近況と掲示板のことが書いてある', () => {
  for (const word of ['近況', '掲示板', '同じ卒業年', '登録を消すと', 'この書き込みは消されました', '週1回', '通報']) {
    expect(SITE_TEXT_DEFAULTS.privacy).toContain(word);
  }
});

describe('HP の作り直しで足した文章', () => {
  it('年表の初期の内容は空（年表の欄を出さない）', () => expect(SITE_TEXT_DEFAULTS.timeline).toBe(''));
  it('いまの動きは呼びかけ', () => expect(SITE_TEXT_DEFAULTS.now).toContain('言い出しっぺ'));
  it('AIの欄は同窓会と AI で作っていることを伝える', () => expect(SITE_TEXT_DEFAULTS.aiStory).toContain('同窓会と AI'));
  it('件数を出さない', () => {
    for (const key of ['now', 'aiStory', 'timeline'] as const) expect(SITE_TEXT_DEFAULTS[key]).not.toMatch(/[0-9０-９]+件/);
  });
});

describe('splitTextSections', () => {
  const { splitTextSections } = require('../src/siteTextSections');
  it('【見出し】の行で区切る', () => {
    expect(splitTextSections('【A】\nあ\n\n【B】\nい')).toEqual([
      { title: 'A', body: 'あ' },
      { title: 'B', body: 'い' },
    ]);
  });
  it('見出しが無ければ、全体を1つにする', () => {
    expect(splitTextSections('あ\n\nい')).toEqual([{ title: null, body: 'あ\n\nい' }]);
  });
  it('最初の見出しより前の文は、見出し無しの1つにする', () => {
    expect(splitTextSections('前置き\n【A】\nあ')).toEqual([
      { title: null, body: '前置き' },
      { title: 'A', body: 'あ' },
    ]);
  });
});
