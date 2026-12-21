import { getMyMember, saveMyMember } from '../src/members';

const mockGet = jest.fn();
const mockSave = jest.fn();
jest.mock('aws-amplify/data', () => ({
  generateClient: () => ({ models: { Member: { get: mockGet } }, mutations: { saveMyRegistration: mockSave } }),
}));
jest.mock('aws-amplify/auth', () => ({
  getCurrentUser: jest.fn().mockResolvedValue({ userId: 'sub-1', username: 'sub-1' }),
}));

const input = { name: ' 山田 太郎 ', gradYear: '２００８', seminar: '品質管理', isPublic: true, shareContacts: '' };
const row = {
  id: 'sub-1', name: '山田 太郎', gradYear: 2008, seminar: '品質管理',
  email: 'a@example.com', isPublic: true, shareContacts: null, status: null,
};
beforeEach(() => [mockGet, mockSave].forEach((f) => f.mockReset()));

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
