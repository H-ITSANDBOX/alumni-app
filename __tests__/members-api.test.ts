import { clearMemberNote, getMyMember, listPublicMembers, saveMyMember, saveMyNote, setBoardMail } from '../src/members';

const mockGet = jest.fn();
const mockSave = jest.fn();
const mockList = jest.fn();
const mockNote = jest.fn();
const mockMail = jest.fn();
const mockClear = jest.fn();
jest.mock('aws-amplify/data', () => ({
  generateClient: () => ({
    models: { Member: { get: mockGet } },
    queries: { listPublicMembers: mockList },
    mutations: { saveMyRegistration: mockSave, saveMyNote: mockNote, setBoardMail: mockMail, clearMemberNote: mockClear },
  }),
}));
jest.mock('aws-amplify/auth', () => ({
  getCurrentUser: jest.fn().mockResolvedValue({ userId: 'sub-1', username: 'sub-1' }),
}));

const input = { name: ' 山田 太郎 ', gradYear: '２００８', seminar: '品質管理', isPublic: true, shareContacts: '' };
const row = {
  id: 'sub-1', name: '山田 太郎', gradYear: 2008, seminar: '品質管理',
  email: 'a@example.com', isPublic: true, shareContacts: null, status: null,
};
beforeEach(() => [mockGet, mockSave, mockList, mockNote, mockMail, mockClear].forEach((f) => f.mockReset()));

it('保存は裏側の処理に頼み、メールは送らない', async () => {
  mockSave.mockResolvedValue({ data: { ok: true, email: 'a@example.com', status: null } });
  const saved = await saveMyMember(input);
  expect(mockSave).toHaveBeenCalledWith(
    { name: '山田 太郎', gradYear: 2008, seminar: '品質管理', isPublic: true, shareContacts: '' },
    { authMode: 'userPool' },
  );
  expect(saved).toEqual({
    id: 'sub-1', name: '山田 太郎', gradYear: 2008, seminar: '品質管理',
    isPublic: true, shareContacts: '', email: 'a@example.com', status: 'pending',
  });
});

it('裏側が断ったら、失敗にする', async () => {
  mockSave.mockResolvedValue({ data: { ok: false, reason: 'emailNotVerified' } });
  await expect(saveMyMember(input)).rejects.toThrow('emailNotVerified');
});

it('自分の情報は、自分の番号で読む。まだ無ければ null', async () => {
  mockGet.mockResolvedValue({ data: row });
  expect((await getMyMember())?.name).toBe('山田 太郎');
  expect(mockGet).toHaveBeenCalledWith({ id: 'sub-1' }, { authMode: 'userPool' });
  mockGet.mockResolvedValue({ data: null });
  expect(await getMyMember()).toBeNull();
});

it('近況とメールの設定を読む。空のメールの設定は「受け取る」', async () => {
  mockGet.mockResolvedValue({ data: row });
  expect(await getMyMember()).toMatchObject({ note: '', noteUpdatedAt: null, boardMail: true });
  mockGet.mockResolvedValue({
    data: { ...row, note: '元気です', noteUpdatedAt: '2026-12-01T00:00:00.000Z', boardMail: false },
  });
  expect(await getMyMember()).toMatchObject({
    note: '元気です', noteUpdatedAt: '2026-12-01T00:00:00.000Z', boardMail: false,
  });
});

it('会員の一覧は、近況も受け取る', async () => {
  const other = { name: '佐藤 花子', gradYear: 2008, seminar: 'OR', note: '元気です', noteUpdatedAt: '2026-12-01T00:00:00.000Z' };
  mockList.mockResolvedValue({ data: [other] });
  expect(await listPublicMembers()).toEqual([other]);
});

it('近況とメールの設定を保存する。裏側が断ったら、理由を入れた失敗にする', async () => {
  mockNote.mockResolvedValue({ data: { ok: true } });
  mockMail.mockResolvedValue({ data: { ok: true } });
  await saveMyNote(' 元気です ');
  await setBoardMail(false);
  expect(mockNote).toHaveBeenCalledWith({ note: '元気です' }, { authMode: 'userPool' });
  expect(mockMail).toHaveBeenCalledWith({ enabled: false }, { authMode: 'userPool' });
  mockNote.mockResolvedValue({ data: { ok: false, reason: 'tooLong' } });
  await expect(saveMyNote('長い')).rejects.toThrow('tooLong');
});

it('会長が近況を消す。裏側が断ったら、失敗にする', async () => {
  mockClear.mockResolvedValue({ data: { ok: true } });
  await clearMemberNote('sub-2');
  expect(mockClear).toHaveBeenCalledWith({ memberId: 'sub-2' }, { authMode: 'userPool' });
  mockClear.mockResolvedValue({ data: { ok: false, reason: 'notFound' } });
  await expect(clearMemberNote('none')).rejects.toThrow('notFound');
});
