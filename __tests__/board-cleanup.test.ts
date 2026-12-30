import { handler as deleteMyRegistration } from '../amplify/functions/delete-my-registration/handler';
import { handler as listPublicMembers } from '../amplify/functions/list-public-members/handler';
import { handler as reviewMember } from '../amplify/functions/review-member/handler';
import { toPublicMembersWithNotes } from '../amplify/functions/shared/board-logic';
import { eraseBoardDataOf } from '../amplify/functions/shared/data-client';

const mockModels = {
  Member: { get: jest.fn(), update: jest.fn(), delete: jest.fn(), list: jest.fn() },
  BoardPost: { list: jest.fn(), update: jest.fn() },
  BoardReport: { list: jest.fn(), delete: jest.fn() },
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
const mockSend = jest.fn();
jest.mock('@aws-sdk/client-cognito-identity-provider', () => ({
  CognitoIdentityProviderClient: jest.fn(() => ({ send: (command: unknown) => mockSend(command) })),
  AdminAddUserToGroupCommand: jest.fn(),
  AdminRemoveUserFromGroupCommand: jest.fn(),
  AdminDeleteUserCommand: jest.fn(),
}));
jest.mock('@aws-amplify/backend/function/runtime', () => ({ getAmplifyDataClientConfig: jest.fn() }));
jest.mock('aws-amplify', () => ({ Amplify: { configure: jest.fn() } }));
jest.mock('aws-amplify/data', () => ({ generateClient: jest.fn() }));

const client = { models: mockModels } as never;

const member = (id: string, over: object = {}) => ({
  id,
  owner: `${id}::${id}`,
  name: `会員${id}`,
  gradYear: 2008,
  seminar: '品質管理',
  isPublic: true,
  status: 'approved',
  email: `${id}@example.com`,
  note: `近況${id}`,
  noteUpdatedAt: '2026-12-01T00:00:00.000Z',
  ...over,
});

const erased = (id: string) => ({ id, body: null, authorId: null, deleted: true });

let posts: { id: string; authorId: string }[];
let reports: { id: string; reporterId: string }[];

beforeEach(() => {
  Object.values(mockModels).forEach((model) => Object.values(model).forEach((f) => f.mockReset()));
  mockSend.mockReset();
  posts = [
    { id: 'p1', authorId: 'a' },
    { id: 'p2', authorId: 'b' },
    { id: 'p3', authorId: 'a' },
  ];
  reports = [
    { id: 'r1', reporterId: 'a' },
    { id: 'r2', reporterId: 'b' },
  ];
  // 1回に1件ずつ返して、ページ送りも確かめる
  mockModels.BoardPost.list.mockImplementation(async ({ filter, nextToken }) => {
    const i = Number(nextToken ?? 0);
    return {
      data: posts.slice(i, i + 1).filter((p) => p.authorId === filter.authorId.eq),
      nextToken: i + 1 < posts.length ? String(i + 1) : null,
    };
  });
  mockModels.BoardReport.list.mockImplementation(async () => ({ data: reports }));
  mockModels.BoardPost.update.mockResolvedValue({ data: {} });
  mockModels.BoardReport.delete.mockResolvedValue({ data: {} });
  mockModels.Member.get.mockImplementation(async ({ id }) => ({ data: member(id) }));
  mockModels.Member.update.mockResolvedValue({ data: {} });
  mockModels.Member.delete.mockResolvedValue({ data: {} });
});

test('その人の書き込みは消した形にし、その人の通報は削除する。ほかの人の分は触らない', async () => {
  await eraseBoardDataOf(client, 'a');
  expect(mockModels.BoardPost.update.mock.calls).toEqual([[erased('p1')], [erased('p3')]]);
  expect(mockModels.BoardReport.delete.mock.calls).toEqual([[{ id: 'r1' }]]);
});

test('書き込みを消せなかったら、本文を含まないエラーにする', async () => {
  mockModels.BoardPost.update.mockResolvedValue({ errors: [{ errorType: 'Boom', message: '本文' }] });
  await expect(eraseBoardDataOf(client, 'a')).rejects.toThrow('書き込みを消せませんでした（Boom）');
});

test('一覧の近況は、同じ卒業年の人にだけ付ける', () => {
  const rows = [member('same'), member('other', { gradYear: 2010 }), member('pending', { status: null })];
  expect(toPublicMembersWithNotes(rows, member('me', { note: null }), ['members'])).toEqual([
    { name: '会員other', gradYear: 2010, seminar: '品質管理' },
    {
      name: '会員same',
      gradYear: 2008,
      seminar: '品質管理',
      note: '近況same',
      noteUpdatedAt: '2026-12-01T00:00:00.000Z',
    },
  ]);
});

test('会員の一覧は、同じ卒業年の近況を付けて返す', async () => {
  mockModels.Member.list.mockResolvedValue({ data: [member('same'), member('other', { gradYear: 2010 })] });
  const out = await listPublicMembers({ identity: { sub: 'me', groups: ['members'] } } as never, {} as never, jest.fn());
  expect((out as { note?: string }[]).map((m) => m.note)).toEqual([undefined, '近況same']);
});

const leave = () =>
  deleteMyRegistration({ identity: { sub: 'a', username: 'a', groups: ['members'] } } as never, {} as never, jest.fn());

test('退会すると、会員の情報より先に掲示板の書き込みと通報を片付ける', async () => {
  await expect(leave()).resolves.toEqual({ ok: true });
  expect(mockModels.BoardPost.update).toHaveBeenCalledTimes(2);
  expect(mockModels.BoardReport.delete).toHaveBeenCalledTimes(1);
  expect(mockModels.BoardReport.delete.mock.invocationCallOrder[0]).toBeLessThan(
    mockModels.Member.delete.mock.invocationCallOrder[0],
  );
});

test('退会で片付けに失敗したら、会員の情報とログインは残す（もう一度できる）', async () => {
  mockModels.BoardPost.update.mockResolvedValue({ errors: [{ errorType: 'Boom' }] });
  await expect(leave()).rejects.toThrow('Boom');
  expect(mockModels.Member.delete).not.toHaveBeenCalled();
  expect(mockSend).not.toHaveBeenCalled();
});

const review = (decision: string) =>
  reviewMember({ arguments: { memberId: 'a', decision } } as never, {} as never, jest.fn());

test('承認を取り消すと、書き込みと通報を片付けて近況も消す', async () => {
  await review('reject');
  expect(mockModels.BoardPost.update.mock.calls).toEqual([[erased('p1')], [erased('p3')]]);
  expect(mockModels.BoardReport.delete).toHaveBeenCalledTimes(1);
  expect(mockModels.Member.update).toHaveBeenCalledWith({
    id: 'a',
    status: 'rejected',
    note: null,
    noteUpdatedAt: null,
  });
});

test('承認の取り消しで片付けに失敗したら、状態は承認済みのまま残す（もう一度押せる）', async () => {
  mockModels.BoardPost.update.mockResolvedValue({ errors: [{ errorType: 'Boom' }] });
  await expect(review('reject')).rejects.toThrow('Boom');
  expect(mockModels.Member.update).not.toHaveBeenCalled();
});

test('承認待ちの人の却下でも、書き込み・通報・近況を消す', async () => {
  mockModels.Member.get.mockResolvedValue({ data: member('a', { status: null }) });
  await review('reject');
  expect(mockModels.BoardPost.update.mock.calls).toEqual([[erased('p1')], [erased('p3')]]);
  expect(mockModels.BoardReport.delete).toHaveBeenCalledTimes(1);
  expect(mockModels.Member.update).toHaveBeenCalledWith({
    id: 'a',
    status: 'rejected',
    note: null,
    noteUpdatedAt: null,
  });
});

test('承認では、書き込みも近況も消さない', async () => {
  mockModels.Member.get.mockResolvedValue({ data: member('a', { status: null }) });
  await review('approve');
  expect(mockModels.BoardPost.update).not.toHaveBeenCalled();
  expect(mockModels.BoardReport.delete).not.toHaveBeenCalled();
  expect(mockModels.Member.update).toHaveBeenCalledWith({ id: 'a', status: 'approved' });
});
