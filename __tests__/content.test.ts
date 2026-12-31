import * as content from '../src/hp/content';

const { HOME, MEMBER_NAV, PUBLIC_NAV } = content;

// content.ts の書き出しにある文字列を全部集める
const strings = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
};
const all = strings(content).join('\n');
const navHrefs = [...PUBLIC_NAV, ...MEMBER_NAV].map((n) => n.href);
const notBuilt = ['/gatherings', '/photos/send'];

it('登録すると使えることに、まだ無い機能を載せない', () => {
  expect(HOME.uses.map((u) => u.title)).not.toContain('集まりを呼びかける');
  for (const href of notBuilt) expect(HOME.uses.map((u) => u.href)).not.toContain(href);
});

it('道のりの2つ目と3つ目は「これから」', () => {
  expect(HOME.roadmap.map((r) => r.when)).toEqual(['いま', 'これから', 'これから']);
});

it('決めていない約束を書かない', () => {
  for (const word of ['数日以内', '約30秒', '改訂', '連絡アプリ', '名前の代わり']) expect(all).not.toContain(word);
});

it('3ステップに1人1,000円の補助がある', () => {
  expect(HOME.steps.some((s) => strings(s).join('').includes('1,000円'))).toBe(true);
});

it('メニューに写真を送る画面が無い', () => {
  for (const href of notBuilt) expect(navHrefs).not.toContain(href);
});

it('「0件」や％を書かない', () => {
  expect(all).not.toMatch(/0件|％|%/);
});

// 掲示板に書くと非公開の人の名前も出る。会員に全部が見えるとも読めないように、この3つで固定する
it('個人情報の要点は、本文と食い違わない', () => {
  expect(content.PUBLIC_PAGES.privacy.facts).toEqual([
    { label: '会員の一覧', value: '公開を選んだ方だけ' },
    { label: '掲示板', value: '書くと名前・卒業年・ゼミが出ます' },
    { label: 'すべて見られる人', value: '会長' },
  ]);
});

it('登録で入れるものに、必須のゼミも書く', () => {
  const input = { label: '入力', value: 'メール・名前・卒業年・ゼミ' };
  expect(content.PUBLIC_PAGES.register.facts).toContainEqual(input);
  expect(HOME.heroFacts).toContainEqual(input);
});
