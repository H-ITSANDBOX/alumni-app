import { readFileSync } from 'fs';
import { join } from 'path';

// v0 で作ったトップページの部品が、取り込みの決まりを守っているか
const src = readFileSync(join(__dirname, '../src/v0/HomePage.tsx'), 'utf8');

describe('v0 の部品の決まり', () => {
  it('1行目が use dom', () => {
    expect(src.split(/\r?\n/)[0]).toMatch(/^['"]use dom['"];?$/);
  });

  it('Next.js・shadcn・アイコン集を使わない', () => {
    expect(src).not.toMatch(/from ['"]next\//);
    expect(src).not.toMatch(/@\/components\/ui/);
    expect(src).not.toMatch(/lucide-react/);
  });

  it('絵文字を使わない', () => {
    expect(src).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('色が移り変わるグラデーションを使わない（方眼紙の線の模様だけは許す）', () => {
    expect(src).not.toMatch(/bg-gradient|radial-gradient/);
    const linear = src.match(/linear-gradient\([^;]*?\)\s*(?=,|;|\n)/g) ?? [];
    for (const g of linear) expect(g).toMatch(/transparent/);
  });

  it('HomePage を既定で書き出す', () => {
    expect(src).toMatch(/export default function HomePage/);
  });

  it('お知らせを並べ替えない（並べ替えはアプリ側で済んでいる）', () => {
    expect(src).not.toMatch(/\.sort\(/);
  });

  it('v0 の見本の画像を使わない', () => {
    expect(src).not.toMatch(/\/images\/|placeholder/);
  });
});
