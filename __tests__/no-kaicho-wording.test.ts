import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

// 会長の決定（2027-01-01）：会員や卒業生が読む文では、動く人を「会長」ではなく「同窓会」と書く
// 管理画面（会長だけが見る）と、コードの説明（// の後ろ）は対象にしない
const root = join(__dirname, '..');
const files = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(join(root, path)).isDirectory()) return files(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
const targets = [
  ...files('src/app').filter((p) => !/admin/.test(p)),
  ...files('src/components'),
  ...files('src/v0'),
  'src/hp/content.ts',
  'src/siteTextDefaults.ts',
];
const withoutComments = (src: string) =>
  src
    .split(/\r?\n/)
    .map((line) => line.replace(/(^|\s)\/\/.*$/, ''))
    .join('\n');

it.each(targets)('%s の画面の文に「会長」を書かない', (path) => {
  expect(withoutComments(readFileSync(join(root, path), 'utf8'))).not.toContain('会長');
});
