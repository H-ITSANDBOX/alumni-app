import { validateInquiry, validateProfile } from '../src/validation';

const ok = { name: '山田 太郎', gradYear: '2008', seminar: '品質管理', isPublic: true, shareContacts: '' };
it('正しい登録は通る', () => expect(validateProfile(ok, 2026)).toBeNull());
it('名前が空なら止める', () => expect(validateProfile({ ...ok, name: '  ' }, 2026)).toBe('名前を入れてください'));
it('名前とゼミは100文字まで', () => {
  expect(validateProfile({ ...ok, name: 'あ'.repeat(101) }, 2026)).toBe('名前は100文字までにしてください');
  expect(validateProfile({ ...ok, seminar: 'あ'.repeat(101) }, 2026)).toBe('卒業研究室（ゼミ）は100文字までにしてください');
});
it('卒業年が数字でなければ止める', () =>
  expect(validateProfile({ ...ok, gradYear: '平成20' }, 2026)).toBe('卒業年は西暦の数字で入れてください（例：2008）'));
it('卒業年が1950年より前か今年より後なら止める', () => {
  expect(validateProfile({ ...ok, gradYear: '1949' }, 2026)).toBe('卒業年は1950年から2026年のあいだで入れてください');
  expect(validateProfile({ ...ok, gradYear: '2027' }, 2026)).toBe('卒業年は1950年から2026年のあいだで入れてください');
});
it('卒業年は全角の数字でも通る', () => expect(validateProfile({ ...ok, gradYear: '２００８' }, 2026)).toBeNull());
it('ゼミが空なら止める', () =>
  expect(validateProfile({ ...ok, seminar: '' }, 2026)).toBe('卒業研究室（ゼミ）を入れてください。分からなければ「不明」と入れてください'));
it('知らせてもよい連絡先は200文字まで', () =>
  expect(validateProfile({ ...ok, shareContacts: 'a'.repeat(201) }, 2026)).toBe('知らせてもよい連絡先は200文字までにしてください'));

const q = { name: '佐藤', email: 'sato@example.com', body: '質問です' };
it('正しい問い合わせは通る', () => expect(validateInquiry(q)).toBeNull());
it('問い合わせの名前が空なら止める', () => expect(validateInquiry({ ...q, name: ' ' })).toBe('名前を入れてください'));
it('問い合わせの名前は100文字まで', () =>
  expect(validateInquiry({ ...q, name: 'あ'.repeat(101) })).toBe('名前は100文字までにしてください'));
it('メールの形でなければ止める', () => expect(validateInquiry({ ...q, email: 'sato' })).toBe('メールアドレスを正しく入れてください'));
it('本文が空なら止める', () => expect(validateInquiry({ ...q, body: ' ' })).toBe('問い合わせの内容を入れてください'));
it('本文は2000文字まで', () =>
  expect(validateInquiry({ ...q, body: 'あ'.repeat(2001) })).toBe('問い合わせの内容は2000文字までにしてください'));
