import { readAuthMode } from '../src/notices';

// admins の人はログインすると別の役割（adminsGroupRole）になり、ゲスト用の読み方では読めない。
// ログイン中はログインの証明（userPool）で読む。
it('ログインしていないときはゲストとして読む', () => {
  expect(readAuthMode(false)).toBe('identityPool');
});

it('ログインしているときはログインの証明で読む', () => {
  expect(readAuthMode(true)).toBe('userPool');
});
