import {
  BoardMember,
  boardYearToRead,
  boardYearToWrite,
  canDeletePost,
  canUseBoard,
  checkText,
  DELETED_TEXT,
  notesForViewer,
  NOTE_MAX,
  POST_MAX,
  PostRow,
  toThreads,
  toYearSummaries,
  validatePost,
  weeklyRecipients,
} from '../amplify/functions/shared/board-logic';

const member = (id: string, over: Partial<BoardMember> = {}): BoardMember => ({
  id,
  name: `会員${id}`,
  gradYear: 2008,
  seminar: 'IE',
  isPublic: true,
  status: 'approved',
  email: `${id}@example.com`,
  ...over,
});

const post = (id: string, over: Partial<PostRow> = {}): PostRow => ({
  id,
  gradYear: 2008,
  authorId: 'a',
  parentId: null,
  body: `本文${id}`,
  deleted: false,
  createdAt: '2026-12-20T00:00:00.000Z',
  ...over,
});

const a = member('a');
const b = member('b');
const c = member('c', { gradYear: 1995 });
const p = member('p', { status: null });

it('文字数の上限は近況200字、書き込み1000字', () => {
  expect(NOTE_MAX).toBe(200);
  expect(POST_MAX).toBe(1000);
  expect(DELETED_TEXT).toBe('この書き込みは消されました');
});

it('グループに残っていても承認済みでなければ掲示板を使えない', () => {
  expect(canUseBoard(['members'], a)).toBe(true);
  expect(canUseBoard(['members'], p)).toBe(false);
  expect(canUseBoard(['members'], null)).toBe(false);
  expect(canUseBoard(['admins'], null)).toBe(true);
  expect(canUseBoard([], a)).toBe(false);
});

it('承認された会員と会長は、どの年も読める。選ばなければ自分の年', () => {
  expect(boardYearToRead(['members'], a, 1995)).toBe(1995);
  expect(boardYearToRead(['members'], a, null)).toBe(2008);
  expect(boardYearToRead(['members'], p, 2008)).toBeNull();
  expect(boardYearToRead([], a, 2008)).toBeNull();
  expect(boardYearToRead(['admins'], null, 1995)).toBe(1995);
  expect(boardYearToRead(['admins'], a, null)).toBe(2008);
  expect(boardYearToRead(['admins'], null, null)).toBeNull();
});

it('書けるのは自分の登録の卒業年だけで、登録が無ければ書けない', () => {
  expect(boardYearToWrite(['admins'], null)).toBeNull();
  expect(boardYearToWrite(['admins'], a)).toBe(2008);
  expect(boardYearToWrite(['members'], a)).toBe(2008);
  expect(boardYearToWrite(['members'], p)).toBeNull();
});

it('空の文章と長すぎる文章を断る。絵文字は1字に数える', () => {
  expect(checkText('  ', 200)).toBe('empty');
  expect(checkText('あ'.repeat(201), 200)).toBe('tooLong');
  expect(checkText('あ'.repeat(200), 200)).toBeNull();
  expect(checkText('😀'.repeat(200), 200)).toBeNull();
});

it('返事への返事、消された書き込み、ほかの年の書き込みには返事を付けられない', () => {
  expect(validatePost('返事', post('r', { parentId: 'x' }), 2008)).toBe('badParent');
  expect(validatePost('返事', post('d', { deleted: true }), 2008)).toBe('badParent');
  expect(validatePost('返事', post('o', { gradYear: 1995 }), 2008)).toBe('badParent');
  expect(validatePost('返事', post('t'), 2008)).toBeNull();
  expect(validatePost('こんにちは', null, 2008)).toBeNull();
  expect(validatePost(' ', null, 2008)).toBe('empty');
  expect(validatePost('あ'.repeat(1001), null, 2008)).toBe('tooLong');
});

it('消せるのは自分の書き込みか会長。消された書き込みは消せない', () => {
  expect(canDeletePost(post('1'), 'a', ['members'])).toBe(true);
  expect(canDeletePost(post('1'), 'b', ['members'])).toBe(false);
  expect(canDeletePost(post('1'), 'b', ['admins'])).toBe(true);
  expect(canDeletePost(post('1', { deleted: true }), 'a', ['members'])).toBe(false);
  expect(canDeletePost(post('1', { deleted: true }), 'b', ['admins'])).toBe(false);
});

it('書き込みは新しい順、返事は親の下に古い順。親の無い返事は出さない', () => {
  const posts = [
    post('old', { createdAt: '2026-12-01T00:00:00.000Z' }),
    post('r2', { parentId: 'old', createdAt: '2026-12-03T00:00:00.000Z' }),
    post('new', { createdAt: '2026-12-10T00:00:00.000Z' }),
    post('r1', { parentId: 'old', createdAt: '2026-12-02T00:00:00.000Z' }),
    post('lost', { parentId: 'none' }),
  ];
  const out = toThreads(posts, [a], 'a');
  expect(out.map((t) => t.id)).toEqual(['new', 'old']);
  expect(out[1].replies.map((r) => r.id)).toEqual(['r1', 'r2']);
  expect(out[0].replies).toEqual([]);
});

it('消された書き込みは、本文も書いた人も出さず、返事は残す', () => {
  const posts = [post('1', { deleted: true, body: '残ってはいけない' }), post('2', { parentId: '1', authorId: 'b' })];
  const [t] = toThreads(posts, [a, b], 'a');
  expect(t).toMatchObject({
    body: DELETED_TEXT,
    authorName: '',
    authorGradYear: null,
    authorSeminar: '',
    deleted: true,
    mine: false,
  });
  expect(t.replies.map((r) => r.authorName)).toEqual(['会員b']);
});

it('登録が消えた人の書き込みは名前を出さない', () => {
  const [t] = toThreads([post('1', { authorId: 'gone' })], [a], 'a');
  expect(t).toMatchObject({ authorName: '', authorGradYear: null, authorSeminar: '', body: '本文1', mine: false });
  const [n] = toThreads([post('2', { authorId: null })], [a], 'a');
  expect(n.authorName).toBe('');
});

it('名前と卒業年は今の登録で出し、卒業年を直しても前の年の掲示板に残る', () => {
  const moved = member('a', { name: '新しい名前', gradYear: 2009, seminar: 'OR', status: null });
  const [t] = toThreads([post('1', { gradYear: 2008 })], [moved], 'b');
  expect(t).toMatchObject({ authorName: '新しい名前', authorGradYear: 2009, authorSeminar: 'OR', mine: false });
});

it('自分の書き込みにだけ印が付く', () => {
  const posts = [post('1', { authorId: 'a' }), post('2', { authorId: 'b', createdAt: '2026-12-19T00:00:00.000Z' })];
  expect(toThreads(posts, [a, b], 'a').map((t) => t.mine)).toEqual([true, false]);
});

const noted = (id: string, over: Partial<BoardMember> = {}) =>
  member(id, { note: `近況${id}`, noteUpdatedAt: '2026-12-20T00:00:00.000Z', ...over });

const noteMembers = [
  noted('same'),
  noted('other', { gradYear: 1995 }),
  noted('pending', { status: null }),
  noted('private', { isPublic: false }),
  noted('blank', { note: '  ' }),
  member('none'),
];

it('会員には同じ卒業年の、承認済みで公開の人の近況だけを返す', () => {
  const out = notesForViewer(noteMembers, a, ['members']);
  expect([...out.keys()]).toEqual(['same']);
  expect(out.get('same')).toEqual({ note: '近況same', noteUpdatedAt: '2026-12-20T00:00:00.000Z' });
});

it('会長にはすべての年の承認済み・公開の人の近況を返す', () => {
  expect([...notesForViewer(noteMembers, null, ['admins']).keys()]).toEqual(['same', 'other']);
});

it('承認待ちの人には近況を返さない', () => {
  expect(notesForViewer(noteMembers, p, ['members']).size).toBe(0);
});

const since = '2026-12-15T00:00:00.000Z';

it('前回より後の、自分以外の書き込みの数を知らせる', () => {
  const posts = [
    post('1', { authorId: 'a' }),
    post('2', { authorId: 'a', parentId: '1' }),
    post('3', { authorId: 'b' }),
    post('old', { authorId: 'b', createdAt: since }),
    post('del', { authorId: 'b', deleted: true }),
  ];
  expect(weeklyRecipients([a, b, c], posts, since)).toEqual([
    { email: 'a@example.com', gradYear: 2008, count: 1 },
    { email: 'b@example.com', gradYear: 2008, count: 2 },
  ]);
});

it('受け取らない人、承認されていない人、メールの無い人、自分の分だけの人には送らない', () => {
  const members = [
    a,
    member('off', { boardMail: false }),
    p,
    member('nomail', { email: '' }),
    member('on', { boardMail: null }),
  ];
  expect(weeklyRecipients(members, [post('1', { authorId: 'a' })], since)).toEqual([
    { email: 'on@example.com', gradYear: 2008, count: 1 },
  ]);
});

it('卒業年ごとに、承認済みの人と、消されていない書き込み・返事を数える。何も無い年は出さない', () => {
  const members = [
    member('1'), member('2'), member('3', { isPublic: false }),
    member('4', { status: 'pending', gradYear: 1999 }),
    member('5', { status: 'rejected', gradYear: 1999 }),
  ];
  const posts = [post('t'), post('r', { parentId: 't' }), post('d', { deleted: true }), post('o', { gradYear: 1995 })];
  expect(toYearSummaries(members, posts)).toEqual([
    { year: 1995, members: 0, recent: 1 },
    { year: 2008, members: 3, recent: 2 },
  ]);
});

it('1人か2人の年は、「公開しない」人を数えず、いることも分からないようにする', () => {
  const hidden = (id: string, gradYear: number) => member(id, { gradYear, isPublic: false });
  const members = [
    hidden('1', 2001),
    hidden('2', 2002), member('3', { gradYear: 2002 }),
    hidden('4', 2003), hidden('5', 2003), hidden('6', 2003),
  ];
  expect(toYearSummaries(members, [])).toEqual([
    { year: 2002, members: 1, recent: 0 },
    { year: 2003, members: 3, recent: 0 },
  ]);
});
