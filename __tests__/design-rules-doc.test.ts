import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

it('決まりの文書がある', () => {
  expect(existsSync(join(root, 'docs/design-rules.md'))).toBe(true);
  const doc = read('docs/design-rules.md');
  for (const word of ['src/hp/theme.ts', 'src/hp/content.ts', 'assets/hp/', 'エージェント']) expect(doc).toContain(word);
});

it('CLAUDE.md から決まりの文書を指す', () => {
  expect(read('CLAUDE.md')).toContain('docs/design-rules.md');
});
