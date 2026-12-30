import { handler } from '../amplify/functions/board-api/handler';
import { listAllBoardPosts } from '../amplify/functions/shared/data-client';

const mockModels = {
  Member: { get: jest.fn(), update: jest.fn(), list: jest.fn() },
  BoardPost: { get: jest.fn(), create: jest.fn(), update: jest.fn(), listBoardPostsByYear: jest.fn() },
  BoardReport: { get: jest.fn(), create: jest.fn(), update: jest.fn(), list: jest.fn() },
};
jest.mock('../amplify/functions/shared/data-client', () => ({
  ...jest.requireActual('../amplify/functions/shared/data-client'),
  // handler は読み込まれたときに窓口を作るので、models は使うときに取り出す
  createDataClient: async () => ({
    get models() {
      return mockModels;
    },
  }),
}));
jest.mock('@aws-amplify/backend/function/runtime', () => ({ getAmplifyDataClientConfig: jest.fn() }));
jest.mock('aws-amplify', () => ({ Amplify: { configure: jest.fn() } }));
jest.mock('aws-amplify/data', () => ({ generateClient: jest.fn() }));
// メールの部品は board-mail.test.ts で確かめる（SES の SDK は jest で読み込めない）
jest.mock('../amplify/functions/shared/mail', () => ({ sendMail: jest.fn() }));

const member = (id: string, over: object = {}) => ({
  id,
  name: `会員${id}`,
  gradYear: 2008,
  seminar: '品質管理',
  isPublic: true,
  status: 'approved',
  email: `${id}@example.com`,
  ...over,
});
const post = (id: string, over: object = {}) => ({
  id,
  gradYear: 2008,
  authorId: 'sub-1',
  parentId: null,
  body: `本文${id}`,
  deleted: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  ...over,
});

let members: Record<string, ReturnType<typeof member>>;
let posts: Record<string, ReturnType<typeof post>>;

const call = (fieldName: string, args: object = {}, sub = 'sub-1', groups = ['members']) =>
  handler({ info: { fieldName }, identity: { sub, groups }, arguments: args } as never) as Promise<any>;
const admin = (fieldName: string, args: object = {}) => call(fieldName, args, 'boss', ['admins']);

beforeEach(() => {
  Object.values(mockModels).forEach((model) => Object.values(model).forEach((f) => f.mockReset()));
  members = {
    'sub-1': member('sub-1'),
    'sub-2': member('sub-2'),
    pending: member('pending', { status: null }),
  };
  posts = {};
  mockModels.Member.get.mockImplementation(async ({ id }) => ({ data: members[id] ?? null }));
  mockModels.Member.list.mockImplementation(async () => ({ data: Object.values(members) }));
  mockModels.Member.update.mockResolvedValue({ data: {} });
  mockModels.BoardPost.get.mockImplementation(async ({ id }) => ({ data: posts[id] ?? null }));
  mockModels.BoardPost.create.mockResolvedValue({ data: {} });
  mockModels.BoardPost.update.mockResolvedValue({ data: {} });
  mockModels.BoardPost.listBoardPostsByYear.mockImplementation(async ({ gradYear }) => ({
    data: Object.values(posts).filter((p) => p.gradYear === gradYear),
  }));
  mockModels.BoardReport.get.mockResolvedValue({ data: null });
  mockModels.BoardReport.create.mockResolvedValue({ data: {} });
  mockModels.BoardReport.update.mockResolvedValue({ data: {} });
  mockModels.BoardReport.list.mockResolvedValue({ data: [] });
});

it.each([
  ['listBoard', {}],
  ['listBoardYears', {}],
  ['writeBoardPost', { body: 'こんにちは' }],
  ['removeBoardPost', { postId: 'p1' }],
  ['reportBoardPost', { postId: 'p1' }],
  ['saveMyNote', { note: '元気です' }],
  ['setBoardMail', { enabled: false }],
])('承認待ちの人は %s を使えない', async (fieldName, args) => {
  posts = { p1: post('p1', { authorId: 'pending' }) };
  await expect(call(fieldName, args, 'pending')).rejects.toThrow('Unauthorized');
  expect(mockModels.BoardPost.create).not.toHaveBeenCalled();
  expect(mockModels.BoardPost.update).not.toHaveBeenCalled();
  expect(mockModels.BoardReport.create).not.toHaveBeenCalled();
  expect(mockModels.Member.update).not.toHaveBeenCalled();
});

it('会員は、年を選ばなければ自分の卒業年の掲示板を読む', async () => {
  posts = { p1: post('p1'), p2: post('p2', { gradYear: 1995 }) };
  const page = await call('listBoard');
  expect(mockModels.BoardPost.listBoardPostsByYear).toHaveBeenCalledWith({ gradYear: 2008 }, expect.anything());
  expect(page.year).toBe(2008);
  expect(page.threads).toEqual([expect.objectContaining({ id: 'p1', authorName: '会員sub-1', mine: true })]);
  expect(page.nextToken).toBeNull();
});

it('会員は、ほかの卒業年の掲示板も読める', async () => {
  posts = { p1: post('p1'), p2: post('p2', { gradYear: 1995, authorId: 'sub-2' }) };
  const page = await call('listBoard', { gradYear: 1995 });
  expect(page.year).toBe(1995);
  expect(page.threads).toEqual([expect.objectContaining({ id: 'p2', mine: false })]);
});

it('呼び出しの名前は、実際の AppSync が渡す形（いちばん外の fieldName）でも読める', async () => {
  const page = await (handler as (e: unknown) => Promise<any>)({
    fieldName: 'listBoard',
    identity: { sub: 'sub-1', groups: ['members'] },
    arguments: {},
  });
  expect(page.year).toBe(2008);
});

it('掲示板は新しい順に20件ずつで、続きは nextToken で読む。返事は親と一緒に出る', async () => {
  for (let i = 1; i <= 21; i++) {
    const day = String(i).padStart(2, '0');
    posts[`p${i}`] = post(`p${i}`, { createdAt: `2026-12-${day}T00:00:00.000Z` });
  }
  posts.r = post('r', { parentId: 'p1', createdAt: '2026-12-25T00:00:00.000Z' });
  const first = await call('listBoard');
  expect(first.threads).toHaveLength(20);
  expect(first.threads[0].id).toBe('p21');
  const rest = await call('listBoard', { nextToken: first.nextToken });
  expect(rest.threads.map((t: { id: string }) => t.id)).toEqual(['p1']);
  expect(rest.threads[0].replies.map((t: { id: string }) => t.id)).toEqual(['r']);
  expect(rest.nextToken).toBeNull();
});

it('登録の無い会長は、年を選ばなければ何も読まない', async () => {
  expect(await admin('listBoard')).toEqual({ year: null, threads: [], nextToken: null });
  expect((await admin('listBoard', { gradYear: 1995 })).year).toBe(1995);
});

it('卒業年ごとの様子は、数だけを返し、登録のある年のこの30日の書き込みだけを読む', async () => {
  members['sub-3'] = member('sub-3', { gradYear: 1995 });
  posts = { p1: post('p1'), p2: post('p2', { gradYear: 1995 }), gone: post('gone', { deleted: true }) };
  expect(await call('listBoardYears')).toEqual([
    { year: 1995, members: 1, recent: 1 },
    { year: 2008, members: 2, recent: 1 },
  ]);
  const asked = mockModels.BoardPost.listBoardPostsByYear.mock.calls.map(([key]) => key);
  expect(asked.map((k) => k.gradYear).sort()).toEqual([1995, 2008]);
  const days = (Date.now() - Date.parse(asked[0].createdAt.gt)) / (24 * 60 * 60 * 1000);
  expect(days).toBeCloseTo(30, 1);
});

it('書き込みは、自分の登録の卒業年と番号で、前後の空白を除いて作る', async () => {
  expect(await call('writeBoardPost', { body: '  こんにちは \n', gradYear: 1995 })).toEqual({ ok: true });
  expect(mockModels.BoardPost.create).toHaveBeenCalledWith({
    gradYear: 2008,
    authorId: 'sub-1',
    parentId: null,
    body: 'こんにちは',
  });
});

it('返事は、同じ年の書き込みに付けられる', async () => {
  posts = { p1: post('p1') };
  expect(await call('writeBoardPost', { body: 'いいね', parentId: 'p1' })).toEqual({ ok: true });
  expect(mockModels.BoardPost.create).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'p1' }));
});

it.each([
  ['無い書き込み', 'none'],
  ['ほかの年の書き込み', 'other'],
])('%sへの返事は断る', async (_, parentId) => {
  posts = { other: post('other', { gradYear: 1995 }) };
  expect(await call('writeBoardPost', { body: 'いいね', parentId })).toEqual({ ok: false, reason: 'badParent' });
  expect(mockModels.BoardPost.create).not.toHaveBeenCalled();
});

it('1001字の書き込みは作らない', async () => {
  expect(await call('writeBoardPost', { body: 'あ'.repeat(1001) })).toEqual({ ok: false, reason: 'tooLong' });
  expect(mockModels.BoardPost.create).not.toHaveBeenCalled();
});

it('登録の無い会長は、書き込めない', async () => {
  expect(await admin('writeBoardPost', { body: 'こんにちは' })).toEqual({ ok: false, reason: 'notAllowed' });
  expect(mockModels.BoardPost.create).not.toHaveBeenCalled();
});

it('他人の書き込みは消せない。自分の書き込みは、本文と書いた人を消して残す', async () => {
  posts = { mine: post('mine'), theirs: post('theirs', { authorId: 'sub-2' }) };
  expect(await call('removeBoardPost', { postId: 'theirs' })).toEqual({ ok: false, reason: 'notAllowed' });
  expect(mockModels.BoardPost.update).not.toHaveBeenCalled();
  expect(await call('removeBoardPost', { postId: 'mine' })).toEqual({ ok: true });
  expect(mockModels.BoardPost.update).toHaveBeenCalledWith({ id: 'mine', body: null, authorId: null, deleted: true });
  expect(await call('removeBoardPost', { postId: 'none' })).toEqual({ ok: false, reason: 'notFound' });
});

it('通報できるのは、消されていない書き込み。ほかの年のものも通報できる', async () => {
  posts = {
    p1: post('p1', { authorId: 'sub-2' }),
    other: post('other', { gradYear: 1995, authorId: 'sub-2' }),
    gone: post('gone', { deleted: true }),
  };
  for (const postId of ['gone', 'none']) {
    expect(await call('reportBoardPost', { postId })).toEqual({ ok: false, reason: 'notFound' });
  }
  expect(mockModels.BoardReport.create).not.toHaveBeenCalled();
  for (const postId of ['p1', 'other']) {
    expect(await call('reportBoardPost', { postId })).toEqual({ ok: true });
    expect(mockModels.BoardReport.create).toHaveBeenCalledWith({ postId, reporterId: 'sub-1' });
  }
});

it('近況は空白を除いて保存し、更新した日を入れる。空なら消す。201字は断る', async () => {
  expect(await call('saveMyNote', { note: ' 元気です ' })).toEqual({ ok: true });
  expect(mockModels.Member.update).toHaveBeenLastCalledWith({
    id: 'sub-1',
    note: '元気です',
    noteUpdatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
  });
  expect(await call('saveMyNote', { note: '' })).toEqual({ ok: true });
  expect(mockModels.Member.update).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'sub-1', note: null }));
  mockModels.Member.update.mockClear();
  expect(await call('saveMyNote', { note: 'あ'.repeat(201) })).toEqual({ ok: false, reason: 'tooLong' });
  expect(mockModels.Member.update).not.toHaveBeenCalled();
});

it('週1回のメールの設定は、自分の登録に保存する', async () => {
  expect(await call('setBoardMail', { enabled: false })).toEqual({ ok: true });
  expect(mockModels.Member.update).toHaveBeenCalledWith({ id: 'sub-1', boardMail: false });
});

it.each(['listReportedPosts', 'resolveBoardReport'])('%s は会長だけ', async (fieldName) => {
  await expect(call(fieldName, { reportId: 'r1', removePost: true })).rejects.toThrow('Unauthorized');
  expect(mockModels.BoardReport.list).not.toHaveBeenCalled();
  expect(mockModels.BoardReport.update).not.toHaveBeenCalled();
});

it('通報の一覧は、まだ決めていないもので、書き込みが残っているものだけ', async () => {
  posts = { p1: post('p1'), gone: post('gone', { deleted: true, body: null }) };
  const report = (id: string, postId: string, over: object = {}) => ({
    id,
    postId,
    reporterId: 'sub-2',
    resolved: null,
    createdAt: '2026-12-02T00:00:00.000Z',
    ...over,
  });
  mockModels.BoardReport.list.mockResolvedValue({
    data: [report('r1', 'p1'), report('r2', 'gone'), report('r3', 'p1', { resolved: true }), report('r4', 'none')],
  });
  expect(await admin('listReportedPosts')).toEqual([
    { id: 'r1', postId: 'p1', postBody: '本文p1', postGradYear: 2008, createdAt: '2026-12-02T00:00:00.000Z' },
  ]);
});

it('通報で書き込みを消すと、その書き込みの通報をすべて済みにする', async () => {
  posts = { p1: post('p1') };
  const reports = [
    { id: 'r1', postId: 'p1' },
    { id: 'r2', postId: 'p1' },
    { id: 'r3', postId: 'p9' },
  ];
  mockModels.BoardReport.get.mockResolvedValue({ data: reports[0] });
  mockModels.BoardReport.list.mockResolvedValue({ data: reports });
  expect(await admin('resolveBoardReport', { reportId: 'r1', removePost: true })).toEqual({ ok: true });
  expect(mockModels.BoardPost.update).toHaveBeenCalledWith({ id: 'p1', body: null, authorId: null, deleted: true });
  expect(mockModels.BoardReport.update.mock.calls).toEqual([
    [{ id: 'r1', resolved: true }],
    [{ id: 'r2', resolved: true }],
  ]);
});

it('そのままにするときは、その通報だけを済みにする。無い通報は notFound', async () => {
  expect(await admin('resolveBoardReport', { reportId: 'r1', removePost: false })).toEqual({
    ok: false,
    reason: 'notFound',
  });
  mockModels.BoardReport.get.mockResolvedValue({ data: { id: 'r1', postId: 'p1' } });
  expect(await admin('resolveBoardReport', { reportId: 'r1', removePost: false })).toEqual({ ok: true });
  expect(mockModels.BoardReport.update.mock.calls).toEqual([[{ id: 'r1', resolved: true }]]);
  expect(mockModels.BoardPost.update).not.toHaveBeenCalled();
});

it('clearMemberNote は会長だけ', async () => {
  await expect(call('clearMemberNote', { memberId: 'sub-2' })).rejects.toThrow('Unauthorized');
  expect(mockModels.Member.update).not.toHaveBeenCalled();
});

it('会長は、会員の近況と更新した日を消せる。無い会員は notFound', async () => {
  expect(await admin('clearMemberNote', { memberId: 'sub-2' })).toEqual({ ok: true });
  expect(mockModels.Member.update.mock.calls).toEqual([[{ id: 'sub-2', note: null, noteUpdatedAt: null }]]);
  mockModels.Member.update.mockClear();
  expect(await admin('clearMemberNote', { memberId: 'none' })).toEqual({ ok: false, reason: 'notFound' });
  expect(mockModels.Member.update).not.toHaveBeenCalled();
});

it('知らない呼び出しは失敗にする', async () => {
  await expect(call('dropEverything')).rejects.toThrow();
});

it('掲示板の書き込みは、since より後をページ送りで最後まで読む', async () => {
  const list = mockModels.BoardPost.listBoardPostsByYear;
  list.mockReset();
  list
    .mockResolvedValueOnce({ data: [post('a')], nextToken: 't' })
    .mockResolvedValueOnce({ data: [post('b')], nextToken: null });
  const rows = await listAllBoardPosts({ models: mockModels } as never, 2008, '2026-11-01T00:00:00.000Z');
  expect(rows.map((r) => r.id)).toEqual(['a', 'b']);
  expect(list).toHaveBeenLastCalledWith(
    { gradYear: 2008, createdAt: { gt: '2026-11-01T00:00:00.000Z' } },
    { nextToken: 't', limit: 500 },
  );
});
