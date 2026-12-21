import { canDeleteRegistration, canSeeMemberList, needsReapproval, toPublicMembers, usernameFromOwner } from '../amplify/functions/shared/member-logic';

it('公開を選んだ承認済みの会員だけを、名前・卒業年・ゼミだけで返す', () => {
  const rows = [
    { name: 'A', gradYear: 2008, seminar: '品質管理', email: 'a@example.com', isPublic: true, shareContacts: 'LINE:a', status: 'approved' },
    { name: 'B', gradYear: 2010, seminar: 'OR', email: 'b@example.com', isPublic: false, status: 'approved' },
    { name: 'C', gradYear: 2012, seminar: 'IE', email: 'c@example.com', isPublic: true, status: null },
    { name: 'D', gradYear: 2015, seminar: 'IE', email: 'd@example.com', isPublic: true, status: 'rejected' },
  ];
  expect(toPublicMembers(rows)).toEqual([{ name: 'A', gradYear: 2008, seminar: '品質管理' }]);
});

it('卒業年の新しい順、同じ年は名前順に並ぶ', () => {
  const row = (gradYear: number, name: string) => ({ name, gradYear, seminar: 'IE', isPublic: true, status: 'approved' });
  const out = toPublicMembers([row(2008, 'い'), row(2010, 'あ'), row(2008, 'あ')]);
  expect(out.map((m) => `${m.gradYear}${m.name}`)).toEqual(['2010あ', '2008あ', '2008い']);
});

it('owner 文字列からユーザー名を取り出す', () => {
  expect(usernameFromOwner('abc-123::abc-123')).toBe('abc-123');
  expect(usernameFromOwner('abc-123')).toBe('abc-123');
});

it('admins は登録を消せない', () => {
  expect(canDeleteRegistration(['admins'])).toBe(false);
  expect(canDeleteRegistration(['members'])).toBe(true);
  expect(canDeleteRegistration([])).toBe(true);
});

it('承認済みの人が名前・卒業年・ゼミを変えたら、もう一度承認が要る', () => {
  const before = { name: '山田', gradYear: 2008, seminar: 'IE', status: 'approved' };
  const same = { name: '山田', gradYear: 2008, seminar: 'IE' };
  expect(needsReapproval(before, same)).toBe(false);
  expect(needsReapproval(before, { ...same, name: '鈴木' })).toBe(true);
  expect(needsReapproval(before, { ...same, gradYear: 2009 })).toBe(true);
  expect(needsReapproval(before, { ...same, seminar: 'OR' })).toBe(true);
  expect(needsReapproval({ ...before, status: null }, { ...same, name: '鈴木' })).toBe(false);
  expect(needsReapproval({ ...before, status: 'rejected' }, { ...same, name: '鈴木' })).toBe(false);
});

it('一覧を見られるのは、会長と、いま承認済みの人だけ（グループに残っていても、取り消されたら見られない）', () => {
  expect(canSeeMemberList(['admins'], null)).toBe(true);
  expect(canSeeMemberList(['members'], 'approved')).toBe(true);
  expect(canSeeMemberList(['members'], 'rejected')).toBe(false);
  expect(canSeeMemberList(['members'], null)).toBe(false);
  expect(canSeeMemberList([], 'approved')).toBe(false);
});
