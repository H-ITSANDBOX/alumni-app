import { getMyMember, saveMyMember } from '../src/members';

const mockModel = { list: jest.fn(), create: jest.fn(), update: jest.fn() };
jest.mock('aws-amplify/data', () => ({ generateClient: () => ({ models: { Member: mockModel } }) }));
jest.mock('aws-amplify/auth', () => ({
  getCurrentUser: jest.fn().mockResolvedValue({ userId: 'sub-1', username: 'sub-1' }),
}));

const input = { name: ' 山田 太郎 ', gradYear: '２００８', seminar: '品質管理', isPublic: true, shareContacts: '' };
const row = {
  id: 'sub-1', owner: 'sub-1::sub-1', name: '山田 太郎', gradYear: 2008, seminar: '品質管理',
  email: 'a@example.com', isPublic: true, shareContacts: null, status: null,
};
beforeEach(() => Object.values(mockModel).forEach((f) => f.mockReset()));

it('初めての登録は、本人の番号を id にして1件だけ作る', async () => {
  mockModel.list.mockResolvedValue({ data: [] });
  mockModel.create.mockResolvedValue({ data: row });
  const saved = await saveMyMember(input, 'a@example.com');
  expect(mockModel.create).toHaveBeenCalledWith(
    { id: 'sub-1', name: '山田 太郎', gradYear: 2008, seminar: '品質管理', isPublic: true, shareContacts: '', email: 'a@example.com' },
    { authMode: 'userPool' },
  );
  expect(saved.status).toBe('pending');
});

it('既にあるときは新しく作らず直す', async () => {
  mockModel.list.mockResolvedValue({ data: [row] });
  mockModel.update.mockResolvedValue({ data: { ...row, status: 'approved' } });
  const saved = await saveMyMember(input, 'a@example.com');
  expect(mockModel.create).not.toHaveBeenCalled();
  expect(mockModel.update).toHaveBeenCalledWith(expect.objectContaining({ id: 'sub-1' }), { authMode: 'userPool' });
  expect(saved.status).toBe('approved');
});

it('会長には全員分が見えるので、自分の分だけを選ぶ', async () => {
  mockModel.list.mockResolvedValue({ data: [{ ...row, id: 'x', owner: 'sub-9::sub-9', name: '別の人' }, row] });
  expect((await getMyMember())?.name).toBe('山田 太郎');
});
