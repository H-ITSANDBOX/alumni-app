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
])('%s は 4.5 以上', (_name, fg, bg) => expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5));

it('白の文字・オレンジ地は 4.5 未満（使わない理由）', () =>
  expect(contrastRatio('#FFFFFF', COLORS.orange)).toBeLessThan(4.5));
