import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { contrastRatio } from '../src/hp/contrast';
import { COLORS } from '../src/hp/theme';

it('白と黒の明るさの差は 21', () => expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1));

it.each([
  ['紺の文字・白地', COLORS.navy, COLORS.bg],
  ['白の文字・紺地', COLORS.bg, COLORS.navy],
  ['濃い文字・オレンジ地', COLORS.onOrange, COLORS.orange],
  ['本文・白地', COLORS.text, COLORS.bg],
  ['薄い文字・白地', COLORS.muted, COLORS.bg],
  ['紺の文字・薄い紺地', COLORS.navy, COLORS.softNavy],
  ['濃い紺の文字・オレンジ地', COLORS.deepNavy, COLORS.orange],
  ['危険の色・白地', COLORS.danger, COLORS.bg],
])('%s は 4.5 以上', (_name, fg, bg) => expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5));

it('白の文字・オレンジ地は 4.5 未満（使わない理由）', () =>
  expect(contrastRatio('#FFFFFF', COLORS.orange)).toBeLessThan(4.5));

const root = join(__dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
// コメントの中の色は数えない（URL の // はコメントとして扱わない）
const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(?<!:)\/\/.*$/gm, '');
const sources = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const path = `${dir}/${e.name}`;
    if (e.isDirectory()) return sources(path);
    return /\.(ts|tsx|css)$/.test(e.name) ? [path] : [];
  });

it('色の値（#RGB・#RRGGBB）は theme.ts と global.css の @theme だけに書く', () => {
  const withHex = sources('src').filter((p) => /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/.test(withoutComments(read(p))));
  expect(withHex.sort()).toEqual(['src/hp/theme.ts', 'src/v0/global.css']);
});

it('global.css の @theme の色は theme.ts と同じ', () => {
  const block = withoutComments(read('src/v0/global.css')).match(/@theme\s*\{([^}]*)\}/)?.[1] ?? '';
  const declared = Object.fromEntries(
    [...block.matchAll(/(--color-[a-z-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim().toUpperCase()]),
  );
  expect(declared).toEqual({
    '--color-navy': COLORS.navy.toUpperCase(),
    '--color-deep-navy': COLORS.deepNavy.toUpperCase(),
    '--color-orange': COLORS.orange.toUpperCase(),
    '--color-pale-navy': COLORS.paleNavy.toUpperCase(),
    '--color-danger': COLORS.danger.toUpperCase(),
    '--color-white': COLORS.white.toUpperCase(),
  });
});
