import { deleteFromBoard, listReports, loadBoard, postToBoard, reportPost, resolveReport } from '../src/board';

const mockList = jest.fn();
const mockReports = jest.fn();
const mockCreate = jest.fn();
const mockDelete = jest.fn();
const mockReport = jest.fn();
const mockResolve = jest.fn();
jest.mock('aws-amplify/data', () => ({
  generateClient: () => ({
    queries: { listBoard: mockList, listBoardReports: mockReports },
    mutations: {
      createBoardPost: mockCreate,
      deleteBoardPost: mockDelete,
      reportBoardPost: mockReport,
      resolveBoardReport: mockResolve,
    },
  }),
}));

const userPool = { authMode: 'userPool' };
const ok = { data: { ok: true, reason: null } };
beforeEach(() => [mockList, mockReports, mockCreate, mockDelete, mockReport, mockResolve].forEach((f) => f.mockReset()));

const post = {
  id: 'p1', authorName: '山田 太郎', authorGradYear: 2008, authorSeminar: '品質管理',
  body: 'こんにちは', deleted: false, createdAt: '2026-12-01T00:00:00.000Z', mine: true,
};

it('掲示板は、年と続きの印を指定せずに読める', async () => {
  const reply = { ...post, id: 'p2', authorGradYear: null, mine: false };
  mockList.mockResolvedValue({ data: { year: 2008, threads: [{ ...post, replies: [reply] }], nextToken: null } });
  expect(await loadBoard()).toEqual({ year: 2008, threads: [{ ...post, replies: [reply] }], nextToken: null });
  expect(mockList).toHaveBeenCalledWith({ gradYear: null, nextToken: null }, userPool);
});

it('年と続きの印を指定して読む。無い値は null にそろえる', async () => {
  mockList.mockResolvedValue({ data: { threads: [] } });
  expect(await loadBoard(1995, 'next')).toEqual({ year: null, threads: [], nextToken: null });
  expect(mockList).toHaveBeenCalledWith({ gradYear: 1995, nextToken: 'next' }, userPool);
});

it('読めなかったら、失敗にする', async () => {
  mockList.mockResolvedValue({ data: null, errors: [{ errorType: 'Unauthorized' }] });
  await expect(loadBoard()).rejects.toThrow('Unauthorized');
});

it('書き込みは前後の空白を除いて送る。返事は親の番号を付ける', async () => {
  mockCreate.mockResolvedValue(ok);
  await postToBoard('  こんにちは ');
  expect(mockCreate).toHaveBeenCalledWith({ body: 'こんにちは', parentId: null }, userPool);
  await postToBoard('返事です', 'p1');
  expect(mockCreate).toHaveBeenLastCalledWith({ body: '返事です', parentId: 'p1' }, userPool);
});

it('裏側が断ったら、理由を入れた失敗にする', async () => {
  mockCreate.mockResolvedValue({ data: { ok: false, reason: 'tooLong' } });
  await expect(postToBoard('長い')).rejects.toThrow('tooLong');
});

it('消す・通報する・通報を決める', async () => {
  [mockDelete, mockReport, mockResolve].forEach((f) => f.mockResolvedValue(ok));
  await deleteFromBoard('p1');
  await reportPost('p2');
  await resolveReport('r1', true);
  expect(mockDelete).toHaveBeenCalledWith({ postId: 'p1' }, userPool);
  expect(mockReport).toHaveBeenCalledWith({ postId: 'p2' }, userPool);
  expect(mockResolve).toHaveBeenCalledWith({ reportId: 'r1', removePost: true }, userPool);
  mockDelete.mockResolvedValue({ data: { ok: false, reason: 'notAllowed' } });
  await expect(deleteFromBoard('p1')).rejects.toThrow('notAllowed');
});

it('通報の一覧を読む', async () => {
  const report = { id: 'r1', postId: 'p1', postBody: '本文', postGradYear: 2008, createdAt: '2026-12-02T00:00:00.000Z' };
  mockReports.mockResolvedValue({ data: [report] });
  expect(await listReports()).toEqual([report]);
  expect(mockReports).toHaveBeenCalledWith(userPool);
});
