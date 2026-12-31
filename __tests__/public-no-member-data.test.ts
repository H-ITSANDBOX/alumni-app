import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

// 誰でも見られるページは、会員のデータを読まない（設計書の決まり5）
const root = join(__dirname, '../src');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

// 公開の画面は、_layout.tsx で見出しを出さない（headerShown: false）画面。トップ（index）も入る
const screens = [...read('app/_layout.tsx').matchAll(/name="([^"]+)" options=\{\{[^}]*headerShown: false/g)].map(
  (m) => `app/${m[1]}.tsx`,
);
const v0 = (readdirSync(join(root, 'v0'), { recursive: true }) as string[])
  .filter((name) => name.endsWith('.tsx'))
  .map((name) => `v0/${name.replace(/\\/g, '/')}`);
const files = [...screens, 'components/PublicPage.tsx', ...v0];

it('調べる対象は、トップと公開の11画面・共通の枠・トップの部品', () => {
  expect(screens).toHaveLength(12);
  expect(screens).toContain('app/index.tsx');
  expect(v0).toContain('v0/HomePage.tsx');
});

it.each(files)('%s は会員のデータを読み込まない', (file) => {
  const src = read(file);
  expect(src).not.toMatch(/(from|import|require)\s*\(?\s*['"][^'"]*\/(members|boardAccess)['"]/);
  expect(src).not.toMatch(/\b(listPublicMembers|getMyMember)\b/);
});
